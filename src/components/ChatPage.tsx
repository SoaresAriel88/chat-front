import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { ChatHeader } from './ChatHeader';
import { ConversationDetails } from './ConversationDetails';
import { ConversationSidebar } from './ConversationSidebar';
import { MessageInput } from './MessageInput';
import { MessageList } from './MessageList';
import { ExternalServices } from './ExternalServices';
import { AdminPanel } from './AdminPanel';

import type { Message } from '../types/chat';

import { useChat } from '../hooks/useChat';
import { useAdmin } from '../hooks/useAdmin';

import { getCurrentUser } from '../lib/currentUser';

type ChatTab =
  | 'internal'
  | 'external'
  | 'admin';

export function ChatPage() {
  const [
    activeTab,
    setActiveTab,
  ] = useState<ChatTab>(
    'internal',
  );

  const [
    replyingTo,
    setReplyingTo,
  ] = useState<Message | null>(
    null,
  );

  const [
    selectedExternalChannel,
    setSelectedExternalChannel,
  ] = useState<'whatsapp' | 'telegram'>('whatsapp');

  const currentUser = getCurrentUser();

  const isAdmin = currentUser?.isAdmin === true;

  const {
    users: adminUsers,
    isLoading: isLoadingAdminUsers,
    error: adminError,
    banUser,
    unbanUser,
    promoteToAdmin,
  } = useAdmin();

  const {
    conversations,
    activeConversation,
    activeParticipants,
    messages,
    isConnected,
    isLoadingMessages,
    isUsingMockData,
    typingUser,

    whatsappQr,
    whatsappStatus,
    whatsappChannelId,

    telegramChannelId,
    telegramStatus,
    telegramQr,

    connectWhatsApp,
    disconnectWhatsApp,
    setupTelegram,
    setupWhatsApp,
    connectTelegram,
    disconnectTelegram,

    selectConversation,
    sendMessage,
    sendReaction,
    deleteMessage,
    editMessage,
    sendAttachment,
    createNewConversation,
    startTyping,
    stopTyping,
    logout,
  } = useChat(
    activeTab === 'admin' ? 'internal' : activeTab,
  );

  const internalConversations =
    useMemo(
      () =>
        conversations.filter(
          (conversation) =>
            !conversation.channelId,
        ),
      [conversations],
    );

  const externalConversations =
    useMemo(
      () =>
        conversations.filter(
          (conversation) =>
            Boolean(
              conversation.channelId,
            ),
        ),
      [conversations],
    );

  const selectedExternalChannelId =
    selectedExternalChannel === 'whatsapp'
      ? whatsappChannelId
      : telegramChannelId;

  const selectedExternalConversations =
    useMemo(
      () =>
        externalConversations.filter(
          (conversation) =>
            conversation.channelId ===
            selectedExternalChannelId,
        ),
      [
        externalConversations,
        selectedExternalChannelId,
      ],
    );

  const whatsappUnreadCount =
    externalConversations
      .filter(
        (conversation) =>
          conversation.channelId === whatsappChannelId,
      )
      .reduce(
        (total, conversation) =>
          total + (conversation.unreadCount ?? 0),
        0,
      );

  const telegramUnreadCount =
    externalConversations
      .filter(
        (conversation) =>
          conversation.channelId === telegramChannelId,
      )
      .reduce(
        (total, conversation) =>
          total + (conversation.unreadCount ?? 0),
        0,
      );

  const isWhatsAppConnected =
    whatsappStatus ===
    'connected';

  const isTelegramConnected =
    telegramStatus ===
    'connected';

  const isExternalConnected =
    isWhatsAppConnected ||
    isTelegramConnected;

  const isSelectedExternalChannelConnected =
    selectedExternalChannel === 'whatsapp'
      ? isWhatsAppConnected
      : isTelegramConnected;

  useEffect(() => {
    if (
      activeTab !== 'internal' ||
      internalConversations.length === 0
    ) {
      return;
    }

    const activeIsInternal =
      activeConversation &&
      internalConversations.some(
        (conversation) =>
          conversation.id ===
          activeConversation.id,
      );

    if (!activeIsInternal) {
      selectConversation(
        internalConversations[0],
      );
    }
  }, [
    activeTab,
    activeConversation,
    internalConversations,
    selectConversation,
  ]);

  useEffect(() => {
    if (
      activeTab !== 'external' ||
      !isExternalConnected ||
      selectedExternalConversations.length === 0
    ) {
      return;
    }

    const activeIsExternal =
      activeConversation &&
      selectedExternalConversations.some(
        (conversation) =>
          conversation.id ===
          activeConversation.id,
      );

    if (!activeIsExternal) {
      selectConversation(
        selectedExternalConversations[0],
      );
    }
  }, [
    activeTab,
    activeConversation,
    selectedExternalConversations,
    isExternalConnected,
    selectConversation,
  ]);

  useEffect(() => {
    if (!isExternalConnected) {
      return;
    }

    setActiveTab('external');
  }, [isExternalConnected]);

  function handleTabChange(
    tab: ChatTab,
  ) {
    setActiveTab(tab);

    setReplyingTo(null);
  }

  function handleReply(
    message: Message,
  ) {
    setReplyingTo(message);
  }

  function handleEdit(
    message: Message,
  ) {
    const currentText = message.content ?? '';

    const newText = window.prompt(
      'Editar mensagem',
      currentText,
    );

    if (
      newText === null ||
      newText.trim() === currentText.trim()
    ) {
      return;
    }

    if (!newText.trim()) {
      return;
    }

    editMessage(message, newText);
  }

  function handleCancelReply() {
    setReplyingTo(null);
  }

  function handleSendMessage(
    content: string,
  ): boolean {
    const wasAccepted = sendMessage(
      content,
      replyingTo?.id ?? null,
    );

    if (!wasAccepted) {
      return false;
    }

    setReplyingTo(null);

    return true;
  }

  const showingExternalServices =
    activeTab === 'external' &&
    !isSelectedExternalChannelConnected;

  const showingExternalChat =
    activeTab === 'external' &&
    isSelectedExternalChannelConnected;

  return (
    <div className="app-shell">

      <aside className="chat-navigation">

        <div className="chat-tabs">

          <button
            type="button"
            className={`chat-tab ${
              activeTab === 'internal'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleTabChange(
                'internal',
              )
            }
          >
            Interno
          </button>

          <button
            type="button"
            className={`chat-tab ${
              activeTab === 'external'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              handleTabChange(
                'external',
              )
            }
          >
            Externo
          </button>

          {isAdmin && (
            <button
              type="button"
              className={`chat-tab ${
                activeTab === 'admin'
                  ? 'active'
                  : ''
              }`}
              onClick={() =>
                handleTabChange(
                  'admin',
                )
              }
            >
              Admin
            </button>
          )}

        </div>

        {activeTab === 'internal' && (
          <ConversationSidebar
            conversations={
              internalConversations
            }
            activeConversationId={
              activeConversation?.id
            }
            isConnected={
              isConnected
            }
            isUsingMockData={
              isUsingMockData
            }
            onSelectConversation={
              selectConversation
            }
            onCreateConversation={
              createNewConversation
            }
            onLogout={logout}
            searchScope="internal"
            showCreateConversation={
              true
            }
          />
        )}

        {showingExternalChat && (
          <ConversationSidebar
            conversations={
              selectedExternalConversations
            }
            activeConversationId={
              activeConversation?.id
            }
            isConnected={
              isConnected
            }
            isUsingMockData={
              isUsingMockData
            }
            onSelectConversation={
              selectConversation
            }
            onCreateConversation={
              async () => {}
            }
            onLogout={logout}
            showCreateConversation={
              false
            }
            showWhatsAppDisconnect={
              true
            }
            onDisconnectWhatsApp={
              disconnectWhatsApp
            }
            onDisconnectTelegram={
              disconnectTelegram
            }
            selectedExternalChannel={
              selectedExternalChannel
            }
            searchScope={selectedExternalChannel}
            whatsappUnreadCount={
              whatsappUnreadCount
            }
            telegramUnreadCount={
              telegramUnreadCount
            }
            onSelectExternalChannel={
              setSelectedExternalChannel
            }
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminPanel
            users={adminUsers}
            isLoading={isLoadingAdminUsers}
            error={adminError}
            onBan={banUser}
            onUnban={unbanUser}
            onPromote={promoteToAdmin}
          />
        )}

        {showingExternalServices && (
          <div className="external-sidebar">
            <div className="external-sidebar-item active">

              <span className="external-sidebar-icon">
                E
              </span>

              <div>
                <strong>
                  Serviços
                </strong>

                <small>
                  Canais externos
                </small>
              </div>

            </div>
          </div>
        )}

      </aside>

      {activeTab === 'internal' && (
        <>
          <section className="chat-panel">

            <ChatHeader
              conversation={
                activeConversation
              }
              participants={
                activeParticipants
              }
            />

            <MessageList
              messages={messages}
              isLoading={
                isLoadingMessages
              }
              typingUser={
                typingUser
              }
              onReply={
                handleReply
              }
              onReact={
                sendReaction
              }
              onDelete={
                deleteMessage
              }
              onEdit={
                handleEdit
              }
            />

            <MessageInput
              disabled={
                !activeConversation
              }
              replyingTo={
                replyingTo
              }
              onCancelReply={
                handleCancelReply
              }
              onSendMessage={
                handleSendMessage
              }
              onSelectAttachment={
                sendAttachment
              }
              onTypingStart={
                startTyping
              }
              onTypingStop={
                stopTyping
              }
            />

          </section>

          <ConversationDetails
            conversation={
              activeConversation
            }
            participants={
              activeParticipants
            }
          />
        </>
      )}

      {showingExternalServices && (
        <main className="external-services-panel">

          <ExternalServices
            whatsappQr={
              whatsappQr
            }
            whatsappStatus={
              whatsappStatus
            }
            whatsappChannelId={
              whatsappChannelId
            }
            onConnectWhatsApp={
              connectWhatsApp
            }
            onDisconnectWhatsApp={
              disconnectWhatsApp
            }
            telegramChannelId={telegramChannelId}
            telegramStatus={telegramStatus}
            telegramQr={telegramQr}
            whatsappUnreadCount={
              whatsappUnreadCount
            }
            telegramUnreadCount={
              telegramUnreadCount
            }
            selectedExternalChannel={
              selectedExternalChannel
            }
            onSelectExternalChannel={
              setSelectedExternalChannel
            }
            onSetupTelegram={setupTelegram}
            onConnectTelegram={connectTelegram}
            onDisconnectTelegram={disconnectTelegram}
            onSetupWhatsApp={setupWhatsApp}
          />

        </main>
      )}

      {showingExternalChat && (
        <>
          <section className="chat-panel">

            <ChatHeader
              conversation={
                activeConversation
              }
              participants={
                activeParticipants
              }
            />

            <MessageList
              messages={messages}
              isLoading={
                isLoadingMessages
              }
              typingUser={
                typingUser
              }
              onReply={
                handleReply
              }
              onReact={
                sendReaction
              }
              onDelete={
                deleteMessage
              }
              onEdit={
                handleEdit
              }
            />

            <MessageInput
              quickReplyConversationId={activeTab === 'external' && selectedExternalChannel === 'whatsapp' ? activeConversation?.id : undefined}
              disabled={
                !activeConversation
              }
              replyingTo={
                replyingTo
              }
              onCancelReply={
                handleCancelReply
              }
              onSendMessage={
                handleSendMessage
              }
              onSelectAttachment={
                sendAttachment
              }
              onTypingStart={
                startTyping
              }
              onTypingStop={
                stopTyping
              }
            />

          </section>

          <ConversationDetails
            conversation={
              activeConversation
            }
            participants={
              activeParticipants
            }
          />
        </>
      )}

    </div>
  );
}
