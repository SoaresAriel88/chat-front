import { useCallback, useEffect, useState } from 'react';

import type { AdminUser } from '../types/admin';

import {
  banUser as banUserRequest,
  getUsers as getUsersRequest,
  promoteToAdmin as promoteToAdminRequest,
  unbanUser as unbanUserRequest,
} from '../services/adminApi';

import { socket } from '../services/socket';

export function useAdmin() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getUsersRequest();
      setUsers(data);
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
      setError('Não foi possível carregar os participantes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    function handlePresenceChanged(payload: {
      userId: string;
      status: 'online' | 'offline';
    }) {
      setUsers((previous) =>
        previous.map((user) =>
          user.id === payload.userId
            ? { ...user, status: payload.status }
            : user,
        ),
      );
    }

    socket.on('users:presence_changed', handlePresenceChanged);

    return () => {
      socket.off('users:presence_changed', handlePresenceChanged);
    };
  }, []);

  const banUser = useCallback(
    async (userId: string) => {
      await banUserRequest(userId);
      await loadUsers();
    },
    [loadUsers],
  );

  const unbanUser = useCallback(
    async (userId: string) => {
      await unbanUserRequest(userId);
      await loadUsers();
    },
    [loadUsers],
  );

  const promoteToAdmin = useCallback(
    async (userId: string) => {
      await promoteToAdminRequest(userId);
      await loadUsers();
    },
    [loadUsers],
  );

  return {
    users,
    isLoading,
    error,
    loadUsers,
    banUser,
    unbanUser,
    promoteToAdmin,
  };
}