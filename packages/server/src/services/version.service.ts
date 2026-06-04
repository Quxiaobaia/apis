/**
 * Version service - Business logic for version history management
 */
import { Types } from 'mongoose';
import { VersionHistoryModel } from '../models/index.js';
import type { VersionTargetType, VersionAction } from '@apis/shared';

export class VersionService {
  /**
   * Record a version snapshot
   */
  async recordVersion(data: {
    targetType: VersionTargetType;
    targetId: string;
    author: string;
    action: VersionAction;
    snapshot: Record<string, unknown>;
    diff?: Record<string, unknown>;
    message?: string;
  }) {
    // Find the previous version for linking
    const previousVersion = await VersionHistoryModel.findOne({
      targetType: data.targetType,
      targetId: new Types.ObjectId(data.targetId),
    }).sort({ createdAt: -1 });

    const version = await VersionHistoryModel.create({
      ...data,
      targetId: new Types.ObjectId(data.targetId),
      author: new Types.ObjectId(data.author),
      previousVersion: previousVersion?._id || null,
    });

    return version;
  }

  /**
   * Get version history for a target
   */
  async getHistory(
    targetType: VersionTargetType,
    targetId: string,
    options: { page?: number; limit?: number } = {},
  ) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      VersionHistoryModel.find({
        targetType,
        targetId: new Types.ObjectId(targetId),
      })
        .populate('author', 'username email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      VersionHistoryModel.countDocuments({
        targetType,
        targetId: new Types.ObjectId(targetId),
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a specific version
   */
  async getVersion(versionId: string) {
    const version = await VersionHistoryModel.findById(versionId)
      .populate('author', 'username email avatar');
    if (!version) {
      const { NotFoundError } = await import('../utils/errors.js');
      throw new NotFoundError('Version', versionId);
    }
    return version;
  }

  /**
   * Compare two versions and return diff
   */
  async compareVersions(versionId1: string, versionId2: string) {
    const [v1, v2] = await Promise.all([
      VersionHistoryModel.findById(versionId1),
      VersionHistoryModel.findById(versionId2),
    ]);

    if (!v1 || !v2) {
      const { NotFoundError } = await import('../utils/errors.js');
      throw new NotFoundError('Version', !v1 ? versionId1 : versionId2);
    }

    return {
      old: v1.snapshot,
      new: v2.snapshot,
      diff: v2.diff,
    };
  }
}
