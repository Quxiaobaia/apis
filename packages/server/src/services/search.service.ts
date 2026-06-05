/**
 * Search service - Global search across project resources
 * Searches: endpoints, data models, test collections
 */
import type { FilterQuery } from 'mongoose';
import {
  ApiEndpointModel,
  InterfaceColModel,
  DataModelModel,
  type IApiEndpoint,
  type IDataModel,
} from '../models';

export interface SearchResult {
  type: 'endpoint' | 'dataModel' | 'testCol';
  _id: string;
  name: string;
  desc?: string;
  method?: string;
  path?: string;
}

export class SearchService {
  /**
   * Search within a project
   * @param projectId - project ID
   * @param query - search query string
   * @param limit - max results per type (default 20)
   */
  async search(projectId: string, query: string, limit = 20): Promise<SearchResult[]> {
    if (!query || query.trim().length === 0) return [];

    const q = query.trim();
    const regex = { $regex: q, $options: 'i' };

    // Search endpoints (name, path)
    const endpointFilter: FilterQuery<IApiEndpoint> = {
      project: projectId,
      $or: [
        { name: regex },
        { path: regex },
        { method: regex },
      ],
    };
    const endpoints = await ApiEndpointModel.find(endpointFilter)
      .select('_id name method path desc')
      .limit(limit)
      .lean();

    // Search data models (name, desc)
    let dataModels: any[] = [];
    try {
      if (DataModelModel) {
        const dmFilter: FilterQuery<IDataModel> = {
          project: projectId,
          $or: [
            { name: regex },
            { desc: regex },
          ],
        };
        dataModels = await DataModelModel.find(dmFilter)
          .select('_id name desc')
          .limit(limit)
          .lean();
      }
    } catch { /* model may not exist */ }

    // Search test collections (name, desc)
    const cols = await InterfaceColModel.find({
      project_id: projectId,
      $or: [
        { name: regex },
        { desc: regex },
      ],
    })
      .select('_id name desc')
      .limit(limit)
      .lean();

    // Build unified results
    const results: SearchResult[] = [
      ...endpoints.map((e) => ({
        type: 'endpoint' as const,
        _id: (e as any)._id.toString(),
        name: e.name || '',
        desc: e.desc || '',
        method: e.method || 'get',
        path: (e as any).path || '',
      })),
      ...dataModels.map((dm) => ({
        type: 'dataModel' as const,
        _id: (dm as any)._id.toString(),
        name: (dm as any).name || '',
        desc: (dm as any).desc || '',
      })),
      ...cols.map((c) => ({
        type: 'testCol' as const,
        _id: (c as any)._id.toString(),
        name: (c as any).name || '',
        desc: (c as any).desc || '',
      })),
    ];

    return results;
  }

  /**
   * Global search across all projects user has access to
   * Used in MainLayout header search
   */
  async globalSearch(userId: string, query: string, limit = 10): Promise<(SearchResult & { projectId: string; projectName: string })[]> {
    if (!query || query.trim().length === 0) return [];

    const q = query.trim();
    const regex = { $regex: q, $options: 'i' };

    // Get user's projects
    const ProjectModel = (await import('../models')).ProjectModel;
    const projects = await ProjectModel.find({
      $or: [
        { 'permissions.user': userId },
        { members: userId },
      ],
    }).select('_id name').lean();

    const projectIds = projects.map((p: any) => (p as any)._id.toString());
    if (projectIds.length === 0) return [];

    // Search endpoints across all user projects
    const endpoints = await ApiEndpointModel.find({
      project: { $in: projectIds },
      $or: [
        { name: regex },
        { path: regex },
      ],
    })
      .select('_id name method path project')
      .limit(limit * 2)
      .lean();

    const results: (SearchResult & { projectId: string; projectName: string })[] = endpoints.map((e: any) => {
      const proj = projects.find((p: any) => (p as any)._id.toString() === e.project?.toString());
      return {
        type: 'endpoint' as const,
        _id: e._id.toString(),
        name: e.name || '',
        method: e.method || 'get',
        path: e.path || '',
        projectId: e.project?.toString() || '',
        projectName: (proj as any)?.name || '',
      };
    });

    return results.slice(0, limit);
  }
}
