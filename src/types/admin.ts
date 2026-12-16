export type AdminUser = {
  id: string;
  name: string;
  email: string;
  status: 'online' | 'offline';
  isBlacklisted: boolean;
  deviceCount?: number;
  createdAt?: string;
};