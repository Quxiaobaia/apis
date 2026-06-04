/**
 * Environment related types
 */

export interface IEnvironmentVariable {
  key: string;
  value: string;
  description: string;
  isSecret: boolean;
}

export interface IEnvironment {
  _id: string;
  name: string;
  project: string;
  variables: IEnvironmentVariable[];
  baseUrl?: string;
  sort: number;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateEnvironment {
  name: string;
  project: string;
  variables?: IEnvironmentVariable[];
  baseUrl?: string;
}

export interface IUpdateEnvironment {
  name?: string;
  variables?: IEnvironmentVariable[];
  baseUrl?: string;
}
