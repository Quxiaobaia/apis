/**
 * Project service - Business logic for project management
 */
import { Types } from 'mongoose';
import { ProjectModel } from '../models';
import { NotFoundError, ConflictError } from '../utils/errors';
import type { ProjectRole } from '@apis/shared';

export class ProjectService {
  async create(data: {
    name: string;
    description?: string;
    teamId: string;
    ownerId: string;
  }) {
    const project = await ProjectModel.create({
      name: data.name,
      description: data.description,
      team: data.teamId,
      members: [data.ownerId],
      permissions: [{ user: data.ownerId, role: 'owner' }],
      settings: {
        baseUrl: '',
        auth: { type: 'none', config: {} },
      },
    });

    return project;
  }

  async findById(projectId: string) {
    const project = await ProjectModel.findById(projectId)
      .populate('team', 'name owner')
      .populate('members', 'username email avatar')
      .populate('permissions.user', 'username email avatar');
    if (!project) throw new NotFoundError('Project', projectId);
    return project;
  }

  async findByTeam(teamId: string) {
    return ProjectModel.find({ team: teamId, isArchived: false })
      .populate('members', 'username email avatar')
      .sort({ createdAt: -1 });
  }

  async findByUser(userId: string) {
    return ProjectModel.find({
      $or: [
        { 'permissions.user': new Types.ObjectId(userId) },
        { members: new Types.ObjectId(userId) },
      ],
      isArchived: false,
    })
      .populate('team', 'name owner')
      .sort({ createdAt: -1 });
  }

  async update(
    projectId: string,
    data: {
      name?: string;
      description?: string;
      settings?: Record<string, unknown>;
      isArchived?: boolean;
    },
  ) {
    const project = await ProjectModel.findByIdAndUpdate(projectId, data, { new: true });
    if (!project) throw new NotFoundError('Project', projectId);
    return project;
  }

  async delete(projectId: string) {
    const project = await ProjectModel.findByIdAndDelete(projectId);
    if (!project) throw new NotFoundError('Project', projectId);
  }

  async addMember(projectId: string, userId: string, role: ProjectRole = 'editor') {
    const project = await ProjectModel.findById(projectId);
    if (!project) throw new NotFoundError('Project', projectId);

    const isMember = project.members.some((m: any) => m.toString() === userId);
    if (isMember) throw new ConflictError('User is already a project member');

    project.members.push(new Types.ObjectId(userId));
    project.permissions.push({ user: new Types.ObjectId(userId), role });
    await project.save();

    return project;
  }

  async removeMember(projectId: string, userId: string) {
    const project = await ProjectModel.findById(projectId);
    if (!project) throw new NotFoundError('Project', projectId);

    project.members = project.members.filter((m: any) => m.toString() !== userId) as any;
    project.permissions = project.permissions.filter(
      (p: any) => p.user.toString() !== userId,
    ) as any;
    await project.save();

    return project;
  }

  async changeMemberRole(projectId: string, userId: string, role: string) {
    const project = await ProjectModel.findById(projectId);
    if (!project) throw new NotFoundError('Project', projectId);

    const permission = project.permissions.find((p: any) => p.user.toString() === userId);
    if (!permission) throw new NotFoundError('Project member', userId);

    permission.role = role as any;
    await project.save();

    return project;
  }

  async changeMemberEmailNotice(projectId: string, userId: string, emailNotice: boolean) {
    const project = await ProjectModel.findById(projectId);
    if (!project) throw new NotFoundError('Project', projectId);

    const member = (project as any).yapi_members?.find(
      (m: any) => String(m.uid) === userId || m.uid === userId,
    );
    if (member) {
      member.email_notice = emailNotice;
      await project.save();
    }

    return project;
  }

  // ---- Data management ----

  async deleteAllEndpoints(projectId: string): Promise<number> {
    const { ApiEndpointModel } = await import('../models');
    const result = await ApiEndpointModel.deleteMany({ project: projectId });
    return result.deletedCount || 0;
  }

  async deleteAllDataModels(projectId: string): Promise<number> {
    try {
      const { DataModelModel } = await import('../models');
      if (!DataModelModel) return 0;
      const result = await DataModelModel.deleteMany({ project: projectId });
      return result.deletedCount || 0;
    } catch {
      return 0;
    }
  }

  async deleteAllTestCols(projectId: string): Promise<number> {
    const { InterfaceColModel } = await import('../models');
    const result = await InterfaceColModel.deleteMany({ project_id: projectId });
    return result.deletedCount || 0;
  }

  async deleteAllMockLogs(projectId: string): Promise<number> {
    try {
      const { MockRequestLogModel } = await import('../models');
      if (!MockRequestLogModel) return 0;
      const result = await MockRequestLogModel.deleteMany({ projectId });
      return result.deletedCount || 0;
    } catch {
      return 0;
    }
  }
}
