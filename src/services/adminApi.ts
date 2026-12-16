import type { AdminUser } from '../types/admin';

import { api } from './api';

export async function getUsers(): Promise<AdminUser[]> {
  const response = await api.get<AdminUser[]>('/users');

  return response.data;
}

export async function banUser(userId: string): Promise<void> {
  await api.post('/blacklist/ban', { userId });
}

export async function unbanUser(userId: string): Promise<void> {
  await api.delete(`/blacklist/${userId}`);
}

export async function promoteToAdmin(userId: string): Promise<void> {
  await api.post(`/users/${userId}/promote-admin`);
}