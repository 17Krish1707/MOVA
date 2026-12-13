import { apiClient, setCsrfToken } from './client';

export type UserRole = 'admin' | 'dispatcher' | 'demo' | 'viewer';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface AuthSessionResponse {
  user: AuthUser;
  csrfToken?: string;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const res = await apiClient.get<AuthSessionResponse>('/api/auth/me');
  if (res.csrfToken) {
    setCsrfToken(res.csrfToken);
  }
  return res.user;
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  const res = await apiClient.post<AuthSessionResponse>('/api/auth/login', {
    email,
    password,
  });
  setCsrfToken(res.csrfToken ?? null);
  return res.user;
}

export async function loginDemoUser(): Promise<AuthUser> {
  const res = await apiClient.post<AuthSessionResponse>('/api/auth/demo');
  setCsrfToken(res.csrfToken ?? null);
  return res.user;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiClient.post<{ message: string }>('/api/auth/logout');
  } finally {
    setCsrfToken(null);
  }
}
