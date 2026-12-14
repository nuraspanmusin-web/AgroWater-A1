import type { AuthResponse, HttpClient, User } from '@/shared/api';

export type ProfilePatch = Partial<Pick<User, 'name' | 'position' | 'organization' | 'phone'>>;

/** Data-access layer of the feature: the only place that knows endpoint URLs. */
export function createAuthApi(http: HttpClient) {
  return {
    login: (email: string, password: string) => http.post<AuthResponse>('/auth/login', { email, password }),
    me: (signal?: AbortSignal) => http.get<User>('/auth/me', { signal }),
    updateProfile: (patch: ProfilePatch) => http.patch<User>('/users/me', patch),
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
