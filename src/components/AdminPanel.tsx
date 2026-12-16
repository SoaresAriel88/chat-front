import {
  Ban,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';

import type { AdminUser } from '../types/admin';

import { Avatar } from './Avatar';

type AdminPanelProps = {
  users: AdminUser[];
  isLoading: boolean;
  error: string | null;

  onBan: (userId: string) => void;
  onUnban: (userId: string) => void;
  onPromote: (userId: string) => void;
};

export function AdminPanel({
  users,
  isLoading,
  error,
  onBan,
  onUnban,
  onPromote,
}: AdminPanelProps) {
  return (
    <aside className="sidebar">

      <div className="sidebar-header">
        <div>
          <span className="eyebrow">Administração</span>

          <h1>Participantes</h1>
        </div>

        <div className="connection-pill">
          {users.length}
        </div>
      </div>

      {error && (
        <div className="mock-alert">{error}</div>
      )}

      <div className="conversation-list">
        {isLoading && (
          <div className="empty-state">
            <Users size={20} />

            <span>Carregando participantes...</span>
          </div>
        )}

        {!isLoading &&
          users.map((user) => (
            <div
              className="conversation-item admin-user-item"
              key={user.id}
            >
              <Avatar
                name={user.name}
                status={user.status}
              />

              <div className="conversation-content">
                <div className="conversation-topline">
                  <strong>{user.name}</strong>

                  <span
                    className={`admin-status admin-status-${user.status}`}
                  >
                    {user.status === 'online'
                      ? 'online'
                      : 'offline'}
                  </span>
                </div>

                <p>{user.email}</p>

                <div className="admin-actions">
                  {user.isBlacklisted ? (
                    <button
                      type="button"
                      className="admin-action admin-action-unban"
                      onClick={() => onUnban(user.id)}
                      title="Restabelecer acesso"
                    >
                      <RotateCcw size={14} />
                      Restabelecer
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="admin-action admin-action-ban"
                      onClick={() => onBan(user.id)}
                      title="Banir usuário"
                    >
                      <Ban size={14} />
                      Banir
                    </button>
                  )}

                  <button
                    type="button"
                    className="admin-action admin-action-promote"
                    onClick={() => onPromote(user.id)}
                    title="Promover a admin"
                  >
                    <ShieldCheck size={14} />
                    Promover
                  </button>
                </div>
              </div>
            </div>
          ))}

        {!isLoading && users.length === 0 && !error && (
          <div className="empty-state">
            <Users size={20} />

            <span>Nenhum participante.</span>
          </div>
        )}
      </div>
    </aside>
  );
}