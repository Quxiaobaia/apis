/**
 * Team related types shared between client and server
 */

export type TeamRole = 'owner' | 'admin' | 'member' | 'guest';

export interface ITeamMember {
  user: string;
  role: TeamRole;
  joinedAt: string;
}

export interface ITeam {
  _id: string;
  name: string;
  description?: string;
  icon?: string;
  owner: string;
  members: ITeamMember[];
  memberCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateTeam {
  name: string;
  description?: string;
  icon?: string;
}

export interface IUpdateTeam {
  name?: string;
  description?: string;
  icon?: string;
}

export interface IAddTeamMember {
  userId: string;
  role: TeamRole;
}

export interface IUpdateTeamMemberRole {
  role: TeamRole;
}
