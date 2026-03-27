export type UserRole = 'patient' | 'doctor' | 'admin';
export type UserStatus = 'active' | 'inactive' | 'banned';

export interface UserInfo {
  id: string;
  username: string;
  role: UserRole;
  email?: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserInfo;
}
