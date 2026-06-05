/**
 * YApi Project 子类型（共享子结构）
 * 避免循环引用，独立文件定义
 */
export interface ProjectEnvHeader {
  name: string;
  value: string;
}

export interface ProjectEnvGlobal {
  name: string;
  value: string;
}

export interface ProjectEnv {
  name: string;
  domain: string;
  header: ProjectEnvHeader[];
  global: ProjectEnvGlobal[];
}

export interface ProjectTag {
  name: string;
  desc: string;
}

export interface ProjectMember {
  uid: number;
  role: string; // 'owner' | 'dev' | 'guest'
  username: string;
  email: string;
  email_notice: boolean;
}
