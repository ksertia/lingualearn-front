import type { User as AppUser } from './user'

export type User = AppUser

export interface LoginCredentials {
  loginInfo: string;
  password: string;
}

// À ajouter dans ~/types/auth.ts (ou dans ton fichier ApiService)
export interface SessionDeviceInfo {
  ip?: string;
  deviceId?: string;
  platform?: string;
  userAgent?: string;
  deviceName?: string;
}

export interface UserSessionItem {
  id: string;
  isCurrent: boolean;
  isExpired: boolean;
  device: SessionDeviceInfo;
  ipAddress: string;
  lastActivity: string;
  createdAt: string;
  expiresAt: string;
}

export interface UserSessionsResponse {
  success: boolean;
  data: {
    current: UserSessionItem;
    history: UserSessionItem[];
  };
}

export interface SessionDeviceInfo {
  ip?: string;
  deviceId?: string;
  platform?: string;
  userAgent?: string;
  deviceName?: string;
}

export interface UserSessionItem {
  id: string;
  isCurrent: boolean;
  isExpired: boolean;
  device: SessionDeviceInfo;
  ipAddress: string;
  lastActivity: string;
  createdAt: string;
  expiresAt: string;
}

export interface UserSessionsResponse {
  success: boolean;
  data: {
    current: UserSessionItem;
    history: UserSessionItem[];
  };
}



export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: {
    tokens: { accessToken: string, refreshToken: string };
    user: User;
  };
}
