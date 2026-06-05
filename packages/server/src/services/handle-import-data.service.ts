/**
 * 导入数据合并处理服务
 * 移植自 YApi common/HandleImportData.js
 * 支持三种合并模式：normal / good / merge
 */

import { ApiEndpointModel, ApiGroupModel } from '../models';
import type { ApiEndpointDocument, ApiGroupDocument } from '../models';
import { resReturn } from '../utils/yapi-response';

type CountObj = Record<string, number>;  // avoids esbuild >> parsing issue

export type ImportMode = 'normal' | 'good' | 'merge';

export interface ImportResult {
  total: number;
  success: number;
  existed: number;
  failed: number;
  errors: string[];
}

export interface ImportOptions {
  projectId: number;
  selectCatId?: number; // 手动选择的分类 ID
  basePath?: string;    // 基础路径，用于 trim 接口路径前缀
  mode?: ImportMode;     // 导入模式
  token?: string;        // 项目 token（用于权限校验）
  currentUser?: { uid: number; role?: string };
}

/**
 * 导入数据主入口
 * 移植自 HandleImportData.js handle()
 *
 * @param apis - 接口数据数组（已转换为 YApi 格式）
 * @param cats - 分类数据数组
 * @param options - 导入选项
 * @param onProgress - 进度回调 (current, total) => void
 */
export async function handleImportData(
  apis: any[],
  cats: any[],
  options: ImportOptions,
  onProgress?: (current: number, total: number, message: string) => void,
): Promise<ImportResult> {
  const { projectId, selectCatId, basePath, mode = 'normal' } = options;

  const result: ImportResult = {
    total: apis.length,
    success: 0,
    existed: 0,
    failed: 0,
    errors: [],
  };

  // 1. 处理分类：创建不存在的分类，建立 name → id 映射
  const catIdMap = await handleAddCat(cats, projectId, selectCatId);

  // 2. 如果提供了 basePath，更新项目配置
  if (basePath) {
    try {
      await ApiGroupModel.updateOne(
        { project_id: projectId },
        { $set: { basepath: basePath } },
      );
    } catch (e) {
      result.errors.push(`更新 basePath 失败: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // 3. 逐条导入接口
  for (let index = 0; index < apis.length; index++) {
    const item = apis[index];

    // Trim basePath 前缀
    if (basePath && item.path && item.path.indexOf(basePath) === 0) {
      item.path = item.path.substr(basePath.length);
    }

    // 确定分类 ID
    let catId = selectCatId;
    if (item.catname && catIdMap[item.catname]) {
      catId = catIdMap[item.catname];
    }

    // 构建接口数据
    const interfaceData = {
      ...item,
      project_id: projectId,
      catid: catId,
    };
    delete interfaceData.catname;
    delete interfaceData.cats;

    try {
      if (mode !== 'normal') {
        // good / merge 模式：使用 save 接口（覆盖更新）
        await saveInterface(interfaceData, mode);
        result.success++;
      } else {
        // normal 模式：使用 add 接口（新增，已存在则跳过）
        const existing = await ApiEndpointModel.findOne({
          project_id: projectId,
          path: interfaceData.path,
          method: interfaceData.method?.toUpperCase(),
        });

        if (existing) {
          result.existed++;
        } else {
          await ApiEndpointModel.create(interfaceData);
          result.success++;
        }
      }
    } catch (e: unknown) {
      const err = e as Error;
      result.failed++;
      result.errors.push(`接口 ${item.title || item.path} 导入失败: ${err.message}`);
    }

    // 进度回调（节流）
    if (onProgress && (index % 10 === 0 || index === apis.length - 1)) {
      onProgress(index + 1, apis.length, `正在导入，已执行 ${index + 1} 个，共 ${apis.length} 个`);
    }
  }

  return result;
}

/**
 * 处理分类：创建不存在的分类
 * 移植自 HandleImportData.js handleAddCat()
 */
async function handleAddCat(
  cats: any[],
  projectId: number,
  selectCatId?: number,
): Promise<CountObj> {
  const catIdMap: Record<string, number> = {};

  if (!cats || !Array.isArray(cats)) {
    return catIdMap;
  }

  // 获取已有分类
  const existingCats = await ApiGroupModel.find({ project_id: projectId }).lean();
  const existingCatMap = new Map<string, number>();
  for (const cat of existingCats) {
    existingCatMap.set((cat as any).name || '', (cat as any).id || (cat as any)._id);
  }

  for (const cat of cats) {
    const catName = cat.name;
    catIdMap[catName] = cat.id;

    // 检查是否已存在
    if (existingCatMap.has(catName)) {
      catIdMap[catName] = existingCatMap.get(catName)!;
    } else {
      // 创建新分类
      try {
        const newCat = await ApiGroupModel.create({
          name: catName,
          project_id: projectId,
          desc: cat.desc || '',
          add_time: Math.floor(Date.now() / 1000),
          up_time: Math.floor(Date.now() / 1000),
        });
        const newCatId = (newCat as any).id || (newCat as any)._id;
        catIdMap[catName] = newCatId;
        cat.id = newCatId;
      } catch (e) {
        console.error(`创建分类 ${catName} 失败:`, e);
      }
    }
  }

  return catIdMap;
}

/**
 * 保存接口（good/merge 模式）
 * 移植自 YApi /api/interface/save 逻辑
 */
async function saveInterface(interfaceData: any, mode: 'good' | 'merge'): Promise<void> {
  const { project_id, path, method } = interfaceData;

  // 查找是否已存在
  const existing = await ApiEndpointModel.findOne({
    project_id,
    path,
    method: method?.toUpperCase(),
  });

  if (existing) {
    // 已存在：更新
    if (mode === 'merge') {
      // merge 模式：合并字段（保留已有值）
      const updateData: any = {};
      for (const key of Object.keys(interfaceData)) {
        if (interfaceData[key] !== undefined && key !== 'id') {
          (updateData as any)[key] = interfaceData[key];
        }
      }
      updateData.up_time = Math.floor(Date.now() / 1000);
      await ApiEndpointModel.updateOne({ _id: (existing as any)._id }, { $set: updateData });
    } else {
      // good 模式：覆盖更新
      interfaceData.up_time = Math.floor(Date.now() / 1000);
      await ApiEndpointModel.updateOne(
        { _id: (existing as any)._id },
        { $set: interfaceData },
      );
    }
  } else {
    // 不存在：创建
    interfaceData.add_time = Math.floor(Date.now() / 1000);
    interfaceData.up_time = Math.floor(Date.now() / 1000);
    await ApiEndpointModel.create(interfaceData);
  }
}

/**
 * 检查接口是否已存在（去重）
 * @returns 已存在的接口数量
 */
export async function checkExistingInterfaces(
  apis: any[],
  projectId: number,
): Promise<number> {
  let existed = 0;
  for (const item of apis) {
    const existing = await ApiEndpointModel.findOne({
      project_id: projectId,
      path: item.path,
      method: item.method?.toUpperCase(),
    });
    if (existing) existed++;
  }
  return existed;
}

/**
 * 格式化导入结果消息
 */
export function formatImportMessage(result: ImportResult): string {
  const parts: string[] = [];
  if (result.success > 0) parts.push(`成功导入 ${result.success} 个`);
  if (result.existed > 0) parts.push(`已存在 ${result.existed} 个`);
  if (result.failed > 0) parts.push(`失败 ${result.failed} 个`);
  return parts.join('，') || '无数据导入';
}
