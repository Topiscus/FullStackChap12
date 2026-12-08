import { apiClient } from './client';
import type {
  User,
  Post,
  LoginResponse,
  PostList,
  ProfileUser,
  UserProfile,
} from '../types';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  register: (email: string, password: string, username: string) =>
    apiClient<LoginResponse>('/auth/register', {
      method: 'POST',
      body: { email, password, username },
    }),
  refresh: () =>
    apiClient<{ accessToken: string }>('/auth/refresh', {
      method: 'POST',
    }),
  logout: () => apiClient<void>('/auth/logout', { method: 'POST' }),
};

export const postsApi = {
  getAll: (filters: {
    search?: string;
    published?: boolean;
    category?: string;
    page?: number;
    limit?: number;
  } = {}) => {
    const query = new URLSearchParams();
    if (filters.search) query.set('search', filters.search);
    if (filters.published !== undefined) {
      query.set('published', String(filters.published));
    }
    if (filters.category) query.set('category', filters.category);
    if (filters.page !== undefined) query.set('page', String(filters.page));
    if (filters.limit !== undefined) query.set('limit', String(filters.limit));
    const queryString = query.toString();
    return apiClient<PostList>(
      `/v1/posts${queryString ? `?${queryString}` : ''}`
    );
  },
  getById: (id: string) => apiClient<Post>(`/v1/posts/${id}`),
  create: (data: { title: string; content: string; categoryNames?: string[] }) =>
    apiClient<Post>('/v1/posts', { method: 'POST', body: data }),
  update: (id: string, data: { title?: string; content?: string }) =>
    apiClient<Post>(`/v1/posts/${id}`, { method: 'PUT', body: data }),
  publish: (id: string) =>
    apiClient<Post>(`/v1/posts/${id}/publish`, { method: 'PATCH' }),
  addCategories: (id: string, categoryNames: string[]) =>
    apiClient<Post>(`/v1/posts/${id}/categories/add`, {
      method: 'PATCH',
      body: { categoryNames },
    }),
  removeCategory: (id: string, categoryName: string) =>
    apiClient<Post>(`/v1/posts/${id}/categories/remove`, {
      method: 'PATCH',
      body: { categoryName },
    }),
  delete: (id: string) => apiClient<void>(`/v1/posts/${id}`, { method: 'DELETE' }),
};

export const usersApi = {
  getProfile: () => apiClient<UserProfile>('/v1/users/me'),
  updateProfile: (data: {
    username: string;
    email: string;
    bio: string;
    avatar: string | null;
  }) => apiClient<ProfileUser>('/v1/users/me', { method: 'PUT', body: data }),
  getAll: () => apiClient<User[]>('/v1/users'),
};
