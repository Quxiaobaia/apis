/**
 * JSON Schema → Mock 数据生成 + Schema 校验
 * 移植自 YApi server/utils/commons.js (schemaToJson + schemaValidator)
 *
 * 依赖：json-schema-faker@0.5.6, mockjs, ajv@8
 *
 * 注意：json-schema-faker@0.5.6 是 CJS 包，tsx 在 ESM 模式下
 * 需要用 createRequire() 来加载
 */
import { createRequire } from 'module';
import Mock from 'mockjs';
import Ajv from 'ajv';

const require = createRequire(import.meta.url);

// jsf 是 CJS 导出
const jsf: any = require('json-schema-faker');

// 扩展 jsf 的 mock 格式 — 使 JSON Schema 中可使用 mockjs 语法
jsf.extend('mock', () => ({
  mock: (xx: any) => Mock.mock(xx),
}));

const defaultOptions = {
  failOnInvalidTypes: false,
  failOnInvalidFormat: false,
};

/**
 * JSON Schema 生成 Mock 数据
 * 对齐 YApi commons.schemaToJson()
 */
export function schemaToJson(schema: any, options: Record<string, any> = {}): any {
  const mergedOptions = { ...defaultOptions, ...options };

  jsf.option(mergedOptions);
  let result: any;
  try {
    result = jsf(schema);
  } catch (err: any) {
    result = err.message;
  }
  jsf.option(defaultOptions);
  return result;
}

/**
 * JSON Schema 校验请求参数
 * 对齐 YApi common/utils.js schemaValidator()
 */
export function schemaValidator(
  schema: any,
  params: any,
): { valid: boolean; message: string } {
  try {
    const ajv = new Ajv({
      format: false,
      meta: false,
    });

    // YApi 使用 JSON Schema draft-04
    const draft04MetaSchema = require('ajv/lib/refs/json-schema-draft-04.json');
    ajv.addMetaSchema(draft04MetaSchema);
    (ajv as any)._opts.defaultMeta = draft04MetaSchema.$id;
    (ajv as any)._refs['http://json-schema.org/schema'] =
      'http://json-schema.org/draft-04/schema';

    // 中文错误信息
    let localize: any;
    try {
      localize = require('ajv-i18n');
    } catch {
      // ajv-i18n not available, use English
    }

    schema = schema || {
      type: 'object',
      title: 'empty object',
      properties: {},
    };

    const validate = ajv.compile(schema);
    const valid = validate(params);

    let message = '';
    if (!valid && localize) {
      localize.zh(validate.errors);
      message += ajv.errorsText(validate.errors, { separator: '\n' });
    }

    return { valid: !!valid, message };
  } catch (e: any) {
    return { valid: false, message: e.message };
  }
}
