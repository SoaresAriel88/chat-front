import {
  LogOut,
  MessageCircle,
  Plus,
  Search,
} from 'lucide-react';

import {
  useState,
  useEffect,
} from 'react';

import type {
  Conversation,
} from '../types/chat';

import { Avatar } from './Avatar';

type ConversationSidebarProps = {
  conversations: Conversation[];

  activeConversationId?: string;

  isConnected: boolean;

  isUsingMockData: boolean;

  onSelectConversation: (
    conversation: Conversation,
  ) => void;

  onCreateConversation: (
    name: string,
  ) => void;

  onLogout: () => void;

  showCreateConversation?: boolean;

  showWhatsAppDisconnect?: boolean;

  onDisconnectWhatsApp?: () => void;

  onDisconnectTelegram?: () => void;

  selectedExternalChannel?: 'whatsapp' | 'telegram';

  searchScope?: 'internal' | 'whatsapp' | 'telegram';

  onSelectExternalChannel?: (
    channel: 'whatsapp' | 'telegram',
  ) => void;

  whatsappUnreadCount?: number;

  telegramUnreadCount?: number;
};

export function ConversationSidebar({
  conversations,
  activeConversationId,
  isConnected,
  isUsingMockData,
  onSelectConversation,
  onCreateConversation,
  onLogout,
  showCreateConversation = true,
  showWhatsAppDisconnect = false,
  onDisconnectWhatsApp,
  onDisconnectTelegram,
  selectedExternalChannel,
  onSelectExternalChannel,
  searchScope,
  whatsappUnreadCount = 0,
  telegramUnreadCount = 0,
}: ConversationSidebarProps) {
  const [
    search,
    setSearch,
  ] = useState('');

  useEffect(() => {
    setSearch('');
  }, [searchScope]);

  const [
    newConversationName,
    setNewConversationName,
  ] = useState('');


  const filteredConversations =
    conversations.filter(
      (conversation) =>
        conversation.name
          .toLowerCase()
          .includes(
            search.toLowerCase(),
          ),
    );


  function handleCreateConversation() {
    onCreateConversation(
      newConversationName,
    );

    setNewConversationName('');
  }

  return (
    <aside className="sidebar">

      <div className="sidebar-header">

        <div>
          <span className="eyebrow">
            Realtime
          </span>

          <h1>
            Chats
          </h1>
        </div>

        <div
          className={`connection-pill ${
            isConnected
              ? 'connected'
              : 'disconnected'
          }`}
        >
          {isConnected
            ? 'Online'
            : 'Offline'}
        </div>

        <button
          type="button"
          className="logout-button"
          onClick={
            onLogout
          }
          aria-label="Sair"
          title="Sair"
        >
          <LogOut
            size={16}
          />
        </button>

      </div>


      {isUsingMockData && (
        <div className="mock-alert">
          Prévia visual ativa.
          Ligue o backend para usar
          dados reais.
        </div>
      )}

      <div className="search-box">

        <Search
          size={16}
        />

        <input
          value={search}
          onChange={(
            event,
          ) =>
            setSearch(
              event.target.value,
            )
          }
          placeholder="Buscar conversation..."
        />

      </div>

      {showCreateConversation && (
        <div className="create-conversation">

          <input
            value={
              newConversationName
            }

            onChange={(
              event,
            ) =>
              setNewConversationName(
                event.target.value,
              )
            }
            placeholder="Nova conversation"
            onKeyDown={(
              event,
            ) => {
              if (
                event.key ===
                'Enter'
              ) {
                handleCreateConversation();
              }
            }}
          />

          <button
            type="button"
            onClick={
              handleCreateConversation
            }
            aria-label="Criar conversation"
          >
            <Plus
              size={18}
            />
          </button>

        </div>
      )}

      {selectedExternalChannel && onSelectExternalChannel && (
        <div className="external-channel-switcher">
          <button
            type="button"
            className={selectedExternalChannel === 'whatsapp' ? 'active' : ''}
            onClick={() => onSelectExternalChannel('whatsapp')}
          >
            WhatsApp
            {whatsappUnreadCount > 0 && (
              <span className="channel-unread-badge">
                {whatsappUnreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={selectedExternalChannel === 'telegram' ? 'active' : ''}
            onClick={() => onSelectExternalChannel('telegram')}
          >
            Telegram
            {telegramUnreadCount > 0 && (
              <span className="channel-unread-badge">
                {telegramUnreadCount}
              </span>
            )}
          </button>
        </div>
      )}


      <div className="conversation-list">

        {filteredConversations.map(
          (
            conversation,
          ) => {
            const isActive =
              conversation.id ===
              activeConversationId;

            const firstParticipant =
              conversation
                .participants?.[1] ??
              conversation
                .participants?.[0];

            return (
              <button
                type="button"
                className={`conversation-item ${
                  isActive
                    ? 'active'
                    : ''
                }`}
                key={
                  conversation.id
                }
                onClick={() =>
                  onSelectConversation(
                    conversation,
                  )
                }
              >

                <Avatar
                  name={
                    conversation.name
                  }
                  imageUrl={
                    conversation.contact?.avatarUrl ??
                    conversation.group?.avatarUrl
                  }
                  status={
                    firstParticipant?.status ??
                    'online'
                  }
                />

                <div className="conversation-content">

                  <div className="conversation-topline">

                    <strong>
                      {
                        conversation.name
                      }
                    </strong>

                    <span>
                      {
                        conversation.updatedAt
                          ? 'agora'
                          : ''
                      }
                    </span>

                  </div>

                  <p>
                    {
                      conversation
                        .lastMessage
                        ?.content ??
                      conversation
                        .description ??
                      'Sem mensagens ainda'
                    }
                  </p>

                </div>

                {!!conversation.unreadCount && (
                  <span className="unread-badge">
                    {
                      conversation.unreadCount
                    }
                  </span>
                )}

              </button>
            );
          },
        )}


        {!filteredConversations.length && (
          <div className="empty-state">

            <MessageCircle
              size={20}
            />

            <span>
              Nenhuma conversa
              encontrada.
            </span>

          </div>
        )}

      </div>


      {showWhatsAppDisconnect &&
        selectedExternalChannel === 'whatsapp' &&
        onDisconnectWhatsApp && (
          <div className="disconnect-whatsapp-container">

            <button
              type="button"
              className="service-button"
              onClick={
                onDisconnectWhatsApp
              }
            >
              Desconectar WhatsApp
            </button>

          </div>
        )}

      {showWhatsAppDisconnect &&
        selectedExternalChannel === 'telegram' &&
        onDisconnectTelegram && (
          <div className="disconnect-whatsapp-container">
            <button
              type="button"
              className="service-button"
              onClick={onDisconnectTelegram}
            >
              Desconectar Telegram
            </button>
          </div>
        )}

    </aside>
  );
}