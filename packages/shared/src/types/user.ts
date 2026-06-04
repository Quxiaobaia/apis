/**
 * User related types shared between client and server
 */

export interface IUser {
  _id: string;
  email: string;
  username: string;
  avatar?: string;
  locale: string;
  teams: string[];
  isVerified: boolean;
  lastLoginAt?: string;
  settings?: IUserSettings;
  createdAt: string;
  updatedAt: string;
}

export interface IUserSettings {
  theme: 'light' | 'dark' | 'system';
  defaultProject?: string;
  editorSettings: {
    fontSize: number;
    tabSize: number;
    keyMap: 'default' | 'vim';
  };
}

export interface ICreateUser {
  email: string;
  username: string;
  password: string;
}

export interface IUpdateUser {
  username?: string;
  avatar?: string;
  locale?: string;
  settings?: Partial<IUserSettings>;
}

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IAuthResponse {
  accessToken: string;
  user: IUser;
}
