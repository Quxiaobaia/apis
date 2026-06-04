/**
 * Follow types - shared between server and client
 */
export interface IFollow {
  _id: string;
  uid: string;
  projectId: string;
  projectName: string;
  icon?: string;
  color?: string;
  addTime: number;
  upTime: number;
}

export interface CreateFollowDto {
  uid: string;
  projectId: string;
  projectName: string;
  icon?: string;
  color?: string;
}

export interface FollowListQuery {
  uid: string;
}
