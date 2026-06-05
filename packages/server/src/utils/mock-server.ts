/**
 * Mock 服务核心逻辑
 * 移植自 YApi server/middleware/mockServer.js
 *
 * 处理 /mock/:projectId/* 请求：
 * 1. 路由拦截 → 提取 projectId + 实际 path
 * 2. 接口匹配（三级）：精确 → query_path → 动态路由
 * 3. Mock 数据生成：JSON Schema / Mock.js 模板 / 原样
 * 4. 项目级 Mock 脚本执行
 * 5. 自定义响应头 / 状态码 / 延迟
 */
import type { FastifyRequest, FastifyReply } from 'fastify';
import { ApiEndpointModel, ProjectModel } from '../models';
import { resReturn } from '../utils/yapi-response';
import mockExtra from '../utils/mock-extra';
import { Mock } from '../utils/mock-extra';
import { schemaToJson, schemaValidator } from '../utils/schema-to-json';
import { handleMockScript } from '../utils/mock-sandbox';

// ============================================================
// 工具函数（从 mockServer.js 移植）
// ============================================================

interface PathParamsResult {
  __weight?: number;
  [key: string]: any;
}

/**
 * 动态路由匹配
 * 对齐 YApi mockServer.js matchApi()
 *
 * 支持三种动态路由格式：
 * - /user/:id    (Express 风格)
 * - /user/{id}   (完整变量)
 * - /user/{id}/posts/{postId} (混合)
 */
function matchApi(apiPath: string, apiRule: string): PathParamsResult | false {
  const apiRules = apiRule.split('/');
  const apiPaths = apiPath.split('/');
  const pathParams: PathParamsResult = { __weight: 0 };

  if (apiPaths.length !== apiRules.length) {
    return false;
  }

  for (let i = 0; i < apiRules.length; i++) {
    if (apiRules[i]) {
      apiRules[i] = apiRules[i].trim();
    } else {
      continue;
    }

    // 完整变量 {param}
    if (
      apiRules[i].length > 2 &&
      apiRules[i][0] === '{' &&
      apiRules[i][apiRules[i].length - 1] === '}'
    ) {
      pathParams[apiRules[i].substr(1, apiRules[i].length - 2)] = apiPaths[i];
    }
    // Express 风格 :param
    else if (apiRules[i].indexOf(':') === 0) {
      pathParams[apiRules[i].substr(1)] = apiPaths[i];
    }
    // 内嵌变量 /user/{id}.json
    else if (
      apiRules[i].length > 2 &&
      apiRules[i].indexOf('{') > -1 &&
      apiRules[i].indexOf('}') > -1
    ) {
      const params: string[] = [];
      apiRules[i] = apiRules[i].replace(/\{(.+?)\}/g, (_src: string, match: string) => {
        params.push(match);
        return '([^\\/\\s]+)';
      });
      const regex = new RegExp(apiRules[i]);
      if (!regex.test(apiPaths[i])) {
        return false;
      }
      const matches = apiPaths[i].match(regex);
      params.forEach((item, index) => {
        pathParams[item] = matches![index + 1];
      });
    }
    // 精确匹配
    else {
      if (apiRules[i] !== apiPaths[i]) {
        return false;
      } else {
        pathParams.__weight++;
      }
    }
  }
  return pathParams;
}

/**
 * 解析 Set-Cookie 值
 * 对齐 YApi mockServer.js parseCookie()
 */
function parseCookie(str: string): { name: string; value: string } | null {
  if (!str || typeof str !== 'string') {
    return null;
  }
  if (str.split(';')[0]) {
    const c = str.split(';')[0].split('=');
    return { name: c[0], value: c[1] || '' };
  }
  return null;
}

/**
 * 严格模式：校验必填字段
 * 对齐 YApi mockServer.js mockValidator()
 */
function mockValidator(
  interfaceData: any,
  request: FastifyRequest,
): { valid: boolean; message: string } {
  let noRequiredArr: string[] = [];
  const method = (interfaceData.method || 'GET').toUpperCase();

  // query 必填校验
  const reqQuery = interfaceData.req_query || [];
  for (let i = 0, l = reqQuery.length; i < l; i++) {
    const curQuery = reqQuery[i];
    if (curQuery && typeof curQuery === 'object' && curQuery.required === '1') {
      if (!(request.query as any)[curQuery.name]) {
        noRequiredArr.push(curQuery.name);
      }
    }
  }

  // form 必填校验（POST/PUT/PATCH 支持 body）
  if (['POST', 'PUT', 'PATCH'].includes(method) && interfaceData.req_body_type === 'form') {
    const reqBodyForm = interfaceData.req_body_form || [];
    for (let j = 0, len = reqBodyForm.length; j < len; j++) {
      const curForm = reqBodyForm[j];
      if (curForm && typeof curForm === 'object' && curForm.required === '1') {
        const body = request.body as any;
        if (body && (body[curForm.name] || body.fields?.[curForm.name] || body.files?.[curForm.name])) {
          continue;
        }
        noRequiredArr.push(curForm.name);
      }
    }
  }

  // JSON Schema 校验
  let schemaValidResult: { valid: boolean; message: string } | undefined;
  if (
    ['POST', 'PUT', 'PATCH'].includes(method) &&
    interfaceData.req_body_type === 'json' &&
    interfaceData.req_body_is_json_schema === true
  ) {
    try {
      const schema = JSON.parse(interfaceData.req_body_other);
      const params = request.body;
      schemaValidResult = schemaValidator(schema, params);
    } catch {
      // ignore parse errors
    }
  }

  if (noRequiredArr.length > 0 || (schemaValidResult && !schemaValidResult.valid)) {
    let message = '错误信息：';
    message += noRequiredArr.length > 0 ? `缺少必须字段 ${noRequiredArr.join(',')}  ` : '';
    message +=
      schemaValidResult && !schemaValidResult.valid
        ? `schema 验证请求参数 ${schemaValidResult.message}`
        : '';

    return { valid: false, message };
  }

  return { valid: true };
}

// ============================================================
// HTTP 方法是否支持 request body
// ============================================================
const HTTP_METHOD_BODY = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// ============================================================
// 主处理函数
// ============================================================

/**
 * Mock 请求处理器
 * 对齐 YApi mockServer.js 中间件核心逻辑
 */
export async function handleMockRequest(request: FastifyRequest, reply: FastifyReply) {
  let path = request.url.split('?')[0]; // 去掉 query string
  const origin = request.headers.origin || '*';

  // CORS headers
  reply.header('Access-Control-Allow-Origin', origin);
  reply.header('Access-Control-Allow-Credentials', 'true');

  // 提取 projectId 和实际请求路径
  // /mock/:projectId/xxx → projectId = :projectId, 实际路径 = /xxx
  const paths = path.split('/');
  const projectId = paths[2];
  path = '/' + paths.slice(3).join('/');

  if (!projectId) {
    return reply.send(resReturn(null, 400, 'projectId不能为空'));
  }

  // 查找项目
  let project: any;
  try {
    project = await ProjectModel.findById(projectId).lean();
  } catch (e: any) {
    return reply.send(resReturn(null, 403, e.message));
  }

  if (!project) {
    return reply.send(resReturn(null, 400, '不存在的项目'));
  }

  // 剥离 basepath
  let newpath: string;
  const basepath = (project as any).basepath || '';
  if (basepath && path.indexOf(basepath) === 0) {
    newpath = path.substr(basepath.length);
  } else {
    newpath = path;
  }

  const method = request.method;

  try {
    // ---- 第一级：精确路径匹配 ----
    let interfaceData: any[] = await (ApiEndpointModel as any).find({
      project: projectId,
      method: method,
      path: newpath,
    }).lean();

    // ---- 第二级：query_path 参数匹配 ----
    const queryPathInterfaces: any[] = await (ApiEndpointModel as any).find({
      project: projectId,
      method: method,
      'queryPath.path': { $exists: true, $ne: '' },
    }).lean();

    if (!interfaceData || interfaceData.length !== queryPathInterfaces.length) {
      let matchFound = false;
      for (let i = 0; i < queryPathInterfaces.length; i++) {
        const currentInterfaceData = queryPathInterfaces[i];
        const curQuery = (currentInterfaceData as any).queryPath;
        if (!curQuery || typeof curQuery !== 'object' || !curQuery.path) {
          continue;
        }

        // 检查路径前缀是否匹配
        const queryPath = curQuery.path as string;
        if (newpath.indexOf(queryPath) !== 0) continue;

        // 检查所有 query 参数是否匹配
        let allParamsMatch = true;
        for (let j = 0; j < curQuery.params.length; j++) {
          const param = curQuery.params[j];
          if ((request.query as any)[param.name] !== param.value) {
            allParamsMatch = false;
            break;
          }
        }

        if (allParamsMatch) {
          interfaceData = [currentInterfaceData];
          matchFound = true;
          break;
        }
      }

      if (!matchFound && !interfaceData?.length) {
        interfaceData = [];
      }
    }

    // ---- 第三级：动态路由匹配 ----
    if (!interfaceData || interfaceData.length === 0) {
      const varInterfaces: any[] = await (ApiEndpointModel as any).find({
        project: projectId,
        method: method,
      }).lean();

      let findInterface: any;
      let weight = 0;

      for (const item of varInterfaces) {
        const m = matchApi(newpath, item.path);
        if (m !== false) {
          if ((m.__weight || 0) >= weight) {
            findInterface = item;
            if (m.__weight !== undefined) weight = m.__weight;
          }
          delete m.__weight;
          // 将动态路由参数合并到 query
          Object.assign(request.query as any, m);
          break;
        }
      }

      if (!findInterface) {
        // CORS 预检请求
        if (method === 'OPTIONS' && request.headers['access-control-request-method']) {
          return handleCorsReply(reply);
        }
        return reply.send(
          resReturn(
            null,
            404,
            `不存在的api, 当前请求path为 ${newpath}， 请求方法为 ${method} ，请确认是否定义此请求。`,
          ),
        );
      }

      interfaceData = [findInterface];
    }

    // 检查是否有多条匹配
    if (interfaceData.length > 1) {
      return reply.send(resReturn(null, 405, '存在多个api，请检查数据库'));
    }

    const iface = interfaceData[0];

    // 严格模式：校验必填字段
    if ((project as any).strice) {
      const validResult = mockValidator(iface, request);
      if (!validResult.valid) {
        return reply.send(
          resReturn(null, 404, `接口字段验证不通过, ${validResult.message}`),
        );
      }
    }

    // ---- Mock 数据生成 ----
    let res: any = iface.res_body || '';
    try {
      if (iface.res_body_type === 'json') {
        if (iface.res_body_is_json_schema === true) {
          // JSON Schema 模式
          const schema = JSON.parse(iface.res_body);
          res = schemaToJson(schema, { alwaysFakeOptionals: true });
        } else {
          // Mock.js 模板 + 变量替换
          let body = request.body as any;
          // 处理 multipart/form-data
          if (
            typeof request.headers['content-type'] === 'string' &&
            request.headers['content-type'].indexOf('multipart/form-data') > -1
          ) {
            body = body?.fields || body;
          }
          res = mockExtra(JSON.parse(iface.res_body), {
            query: request.query,
            body: body,
            params: { ...(request.query as any), ...(typeof body === 'object' ? body : {}) },
          });
        }

        try {
          res = Mock.mock(res);
        } catch (e: any) {
          console.error('[Mock] Mock.mock error:', e.message);
        }
      }

      // ---- 构建 Mock 上下文 ----
      let body = request.body as any;
      if (
        typeof request.headers['content-type'] === 'string' &&
        request.headers['content-type'].indexOf('multipart/form-data') > -1
      ) {
        body = body?.fields || body;
      }

      const context = {
        projectData: project,
        interfaceData: iface,
        header: request.headers,
        query: request.query,
        body: body,
        mockJson: res,
        resHeader: {} as Record<string, any>,
        httpCode: 200,
        delay: 0,
        cookie: request.headers.cookie || '',
      };

      // 执行项目级 Mock 脚本
      if ((project as any).is_mock_open && (project as any).project_mock_script) {
        handleMockScript((project as any).project_mock_script, context);
      }

      // 延迟响应
      if (context.delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, context.delay));
      }

      // 设置自定义响应头
      if (context.resHeader && typeof context.resHeader === 'object') {
        for (const key of Object.keys(context.resHeader)) {
          const value = context.resHeader[key];

          if (key === 'Set-Cookie') {
            // Set-Cookie 特殊处理
            const cookies = Array.isArray(value) ? value : [value];
            for (const cookieStr of cookies) {
              if (typeof cookieStr === 'string') {
                const parsed = parseCookie(cookieStr);
                if (parsed && typeof parsed === 'object') {
                  reply.setCookie(parsed.name, parsed.value, {
                    maxAge: 864000,
                    httpOnly: false,
                  });
                }
              }
            }
          } else {
            reply.header(key, value as any);
          }
        }
      }

      reply.status(context.httpCode);
      return reply.send(context.mockJson);
    } catch (e: any) {
      console.error('[Mock] Error:', e.message);
      return reply.send({
        errcode: 400,
        errmsg: '解析出错，请检查。Error: ' + e.message,
        data: null,
      });
    }
  } catch (e: any) {
    console.error('[Mock] Error:', e.message);
    return reply.send(resReturn(null, 409, e.message));
  }
}

/**
 * CORS 预检请求处理
 * 对齐 YApi mockServer.js handleCorsRequest()
 */
function handleCorsReply(reply: FastifyReply) {
  reply.header('Access-Control-Allow-Origin', '*');
  reply.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, HEADER, PATCH, OPTIONS');
  reply.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  reply.header('Access-Control-Allow-Credentials', 'true');
  reply.header('Access-Control-Max-Age', '1728000');
  reply.send('ok');
}
