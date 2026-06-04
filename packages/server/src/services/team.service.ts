/**
 * Team service - Business logic for team management
 */
import type { FastifyInstance } from 'fastify';
import { Types } from 'mongoose';
import { TeamModel, UserModel } from '../models/index.js';
import { TeamMember, type TeamClass } from '../models/Team.js';
import { NotFoundError, ForbiddenError, ConflictError, BadRequestError } from '../utils/errors.js';
import type { TeamRole } from '@apis/shared';

export class TeamService {
  async create(data: { name: string; description?: string; icon?: string }, ownerId: string) {
    const team = await TeamModel.create({
      ...data,
      owner: ownerId,
      members: [{ user: ownerId, role: 'owner', joinedAt: new Date() }],
      memberCount: 1,
    });

    // Add team to user's teams array
    await UserModel.findByIdAndUpdate(ownerId, { $push: { teams: team._id } });

    return team;
  }

  async findById(teamId: string) {
    const team = await TeamModel.findById(teamId).populate('owner', 'username email avatar');
    if (!team) throw new NotFoundError('Team', teamId);
    return team;
  }

  async findByUser(userId: string) {
    return TeamModel.find({ 'members.user': new Types.ObjectId(userId) })
      .populate('owner', 'username email avatar')
      .sort({ createdAt: -1 });
  }

  async update(teamId: string, data: { name?: string; description?: string; icon?: string }) {
    const team = await TeamModel.findByIdAndUpdate(teamId, data, { new: true });
    if (!team) throw new NotFoundError('Team', teamId);
    return team;
  }

  async delete(teamId: string) {
    const team = await TeamModel.findById(teamId);
    if (!team) throw new NotFoundError('Team', teamId);

    // Remove team from all members' teams array
    await UserModel.updateMany({ teams: team._id }, { $pull: { teams: team._id } });

    await team.deleteOne();
  }

  async addMember(teamId: string, userId: string, role: TeamRole = 'member') {
    const team = await TeamModel.findById(teamId);
    if (!team) throw new NotFoundError('Team', teamId);

    // Check if already a member
    const isMember = team.members.some((m) => m.user.toString() === userId);
    if (isMember) throw new ConflictError('User is already a team member');

    team.members.push({ user: new Types.ObjectId(userId), role, joinedAt: new Date() });
    team.memberCount = team.members.length;
    await team.save();

    // Add team to user's teams array
    await UserModel.findByIdAndUpdate(userId, { $push: { teams: team._id } });

    return team;
  }

  async removeMember(teamId: string, userId: string) {
    const team = await TeamModel.findById(teamId);
    if (!team) throw new NotFoundError('Team', teamId);

    if (team.owner.toString() === userId) {
      throw new BadRequestError('Cannot remove team owner. Transfer ownership first.');
    }

    team.members = team.members.filter((m) => m.user.toString() !== userId) as any;
    team.memberCount = team.members.length;
    await team.save();

    // Remove team from user's teams array
    await UserModel.findByIdAndUpdate(userId, { $pull: { teams: team._id } });

    return team;
  }

  async updateMemberRole(teamId: string, userId: string, role: TeamRole) {
    const team = await TeamModel.findById(teamId);
    if (!team) throw new NotFoundError('Team', teamId);

    if (team.owner.toString() === userId) {
      throw new BadRequestError('Cannot change team owner role. Transfer ownership instead.');
    }

    const member = team.members.find((m) => m.user.toString() === userId);
    if (!member) throw new NotFoundError('Team member', userId);

    member.role = role;
    await team.save();

    return team;
  }
}
