/**
 * User related types shared between client and server
 */

export interface IUser {
  _id: string;
  email: string;
  username: string;
  role: string;
  type: string;
  study: boolean;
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

/**
 * YApi-aligned auth response:
 * Returns uid/email/username/role/type/study + accessToken.
 * The full user object is NOT returned (YApi compatibility).
 */
export interface IAuthResponse {
  uid: string;
  email: string;
  username: string;
  role: string;
  type: string;
  study: boolean;
  accessToken: string;
}
