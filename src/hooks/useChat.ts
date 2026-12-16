import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  getCurrentUser,
  clearCurrentUser,
} from '../lib/currentUser';

import {
  createConversation,
  getConversationMessages,
  getConversations,
  getChannels,
  createChannel,
  getChannelStatus,
  connectChannel,
  disconnectChannel,
  uploadAttachment as uploadAttachmentRequest,
} from '../services/chatApi';

import {
  refreshSocketAuth,
  socket,
} from '../services/socket';

import type {
  Conversation,
  Message,
  MessageReaction,
  SocketAckResponse,
  User,
} from '../types/chat';

type ChatTab =
  | 'internal'
  | 'external';

type IncomingSocketMessage = {
  id?: string;

  tenantId: string;

  room?: string;

  conversationId?: string;

  channelId?: string | null;

  authorId: string | null;

  isFromMe?: boolean;

  author?: Message['author'] | string | null;

  contact?: Message['contact'] | null;

  replyTo?: Message['replyTo'] | null;
  reply?: Message['reply'] | null;
  replyToMessage?: Message['replyToMessage'] | null;

  type?: Message['type'];

  status?: Message['status'];

  reactions?: Message['reactions'];
  interactive?: Message['interactive'];

  content?: string | null;

  fileUrl?: string | null;

  fileName?: string | null;

  mimeType?: string | null;

  fileSize?: number | null;

  audioDuration?: number | null;

  videoDuration?: number | null;

  createdAt?: string | Date;

  deletedAt?: string | null;
  deletedForMe?: boolean;

  editedAt?: string | null;
};

type OnlineUsersPayload = {
  room: string;

  users: User[];
};

type TypingPayload = {
  room: string;

  author?: string;

  authorName?: string;
};

type ConversationUpdatedPayload = {
  conversationId: string;

  tenantId: string;

  channelId?: string | null;

  conversation: Conversation;

  lastMessage: {
    id: string;

    type: Message['type'];

    content: string | null;

    fileName?: string | null;

    createdAt: string | Date;

    authorId: string | null;

    isFromMe?: boolean;

    author?: Message['author'];

    contact?: Message['contact'];

    fileUrl?: string | null;

    mimeType?: string | null;

    fileSize?: number | null;

    audioDuration?: number | null;

    videoDuration?: number | null;
  };
};

type WhatsAppQrPayload = {
  channelId: string;

  qrCode: string;
};

type WhatsAppConnectionPayload = {
  channelId: string;

  status:
    | 'connected'
    | 'connecting'
    | 'disconnected';
};

function normalizeDate(
  value?: string | Date,
): string {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value) {
    return value;
  }

  return new Date().toISOString();
}

function normalizeIncomingMessage(
  raw: IncomingSocketMessage,
  fallbackAuthor?: Message['author'],
): Message {
  const author =
    typeof raw.author === 'string'
      ? {
          id: raw.authorId ?? '',
          name: raw.author,
        }
      : raw.author ??
        fallbackAuthor ??
        null;

  return {
    id:
      raw.id ??
      crypto.randomUUID(),

    tenantId:
      raw.tenantId,

    conversationId:
      raw.conversationId ??
      raw.room ??
      '',

    authorId:
      raw.authorId ?? null,

    isFromMe:
      raw.isFromMe ?? false,

    status:
      raw.status ?? 'SENT',

    interactive: raw.interactive ?? null,
    reactions:
      raw.reactions ?? [],

    author,

    contact:
      raw.contact ?? null,

    replyTo:
      raw.replyTo ??
      raw.reply ??
      raw.replyToMessage ??
      null,

    type:
      raw.type ?? 'TEXT',

    content:
      raw.content ?? null,

    fileUrl:
      raw.fileUrl ?? null,

    fileName:
      raw.fileName ?? null,

    mimeType:
      raw.mimeType ?? null,

    fileSize:
      raw.fileSize ?? null,

    audioDuration:
      raw.audioDuration ?? null,

    videoDuration:
      raw.videoDuration ?? null,

    createdAt:
      normalizeDate(raw.createdAt),

    deletedAt: raw.deletedAt ?? null,
    deletedForMe: raw.deletedForMe ?? false,

    editedAt: raw.editedAt ?? null,
  };
}

function hasSameReactionOwner(
  reaction: MessageReaction,
  updatedReaction: MessageReaction,
) {
  if (reaction.id === updatedReaction.id) {
    return true;
  }

  if (updatedReaction.authorId && reaction.authorId) {
    return reaction.authorId === updatedReaction.authorId;
  }

  if (updatedReaction.contactId && reaction.contactId) {
    return reaction.contactId === updatedReaction.contactId;
  }

  if (
    !updatedReaction.authorId &&
    !updatedReaction.contactId &&
    !reaction.authorId &&
    !reaction.contactId
  ) {
    return reaction.emoji === updatedReaction.emoji;
  }

  return false;
}

function sortMessagesByRecentFirst(messages: Message[]) {
  return [...messages].sort(
    (firstMessage, secondMessage) =>
      new Date(firstMessage.createdAt).getTime() -
      new Date(secondMessage.createdAt).getTime(),
  );
}

function getLastMessagePreview(
  lastMessage: {
    type: Message['type'];

    content: string | null;

    fileName?: string | null;
  },
): string {
  if (lastMessage.content?.trim()) {
    return lastMessage.content;
  }

  switch (lastMessage.type) {
    case 'IMAGE':
      return '🖼️ Imagem';

    case 'VIDEO':
      return '🎥 Vídeo';

    case 'AUDIO':
      return '🎤 Áudio';

    case 'STICKER':
      return '🎨 Figurinha';

    case 'FILE':
      return lastMessage.fileName
        ? `📎 ${lastMessage.fileName}`
        : '📎 Arquivo';

    case 'TEXT':
    default:
      return '';
  }
}

export function useChat(
  activeTab: 'internal' | 'external',
) {
  const currentUser = useMemo(
    () => getCurrentUser(),
    [],
  );

  const [
    conversations,
    setConversations,
  ] = useState<Conversation[]>([]);

  const [
    activeConversation,
    setActiveConversation,
  ] = useState<Conversation | null>(null);

  const [
    messages,
    setMessages,
  ] = useState<Message[]>([]);

  const [
    onlineUsers,
    setOnlineUsers,
  ] = useState<User[]>([]);

  const [
    isConnected,
    setIsConnected,
  ] = useState(false);

  const [
    isLoadingMessages,
    setIsLoadingMessages,
  ] = useState(false);

  const [
    isUsingMockData,
    setIsUsingMockData,
  ] = useState(false);

  const [
    typingUser,
    setTypingUser,
  ] = useState<string | null>(null);

  const [
    joinedRoomId,
    setJoinedRoomId,
  ] = useState<string | null>(null);

  const [
    whatsappQr,
    setWhatsappQr,
  ] = useState<string | null>(null);

  const [
    whatsappStatus,
    setWhatsappStatus,
  ] = useState<
    'connected'
    | 'connecting'
    | 'disconnected'
  >('disconnected');

  const [
    whatsappChannelId,
    setWhatsappChannelId,
  ] = useState<string | null>(null);

  const [
    telegramChannelId,
    setTelegramChannelId,
  ] = useState<string | null>(null);

  const [
    telegramStatus,
    setTelegramStatus,
  ] = useState<'connected' | 'connecting' | 'disconnected'>('disconnected');

  const [
    telegramQr,
    setTelegramQr,
  ] = useState<string | null>(null);

  const activeConversationIdRef =
    useRef<string | null>(null);

  const previousRoomRef =
    useRef<string | null>(null);

  const activeParticipants =
    onlineUsers;

  const addConversation = useCallback(
    (
      conversation: Conversation,
    ) => {
      setConversations(
        (previous) => {
          const exists =
            previous.some(
              (item) =>
                item.id ===
                conversation.id,
            );

          if (exists) {
            return previous;
          }

          return [
            conversation,
            ...previous,
          ];
        },
      );
    },
    [],
  );

  const updateConversation = useCallback(
    (
      payload: ConversationUpdatedPayload,
    ) => {
      if (
        activeConversationIdRef.current ===
        payload.conversationId
      ) {
        const latestMessage = normalizeIncomingMessage({
          id: payload.lastMessage.id,
          tenantId: payload.tenantId,
          conversationId: payload.conversationId,
          channelId:
            payload.channelId ??
            payload.conversation.channelId,
          authorId: payload.lastMessage.authorId,
                isFromMe: payload.lastMessage.isFromMe,
          author: payload.lastMessage.author,
          contact: payload.lastMessage.contact,
          type: payload.lastMessage.type,
          content: payload.lastMessage.content,
          fileUrl: payload.lastMessage.fileUrl,
          fileName: payload.lastMessage.fileName,
          mimeType: payload.lastMessage.mimeType,
          fileSize: payload.lastMessage.fileSize,
          audioDuration: payload.lastMessage.audioDuration,
          videoDuration: payload.lastMessage.videoDuration,
          createdAt: payload.lastMessage.createdAt,
        });

        setMessages((previousMessages) => {
          if (
            previousMessages.some(
              (message) => message.id === latestMessage.id,
            )
          ) {
            return previousMessages;
          }

          return sortMessagesByRecentFirst([
            latestMessage,
            ...previousMessages,
          ]);
        });

        void getConversationMessages(payload.conversationId)
          .then((apiMessages) => {
            if (
              activeConversationIdRef.current !==
              payload.conversationId
            ) {
              return;
            }

            const loadedMessages = apiMessages.map(
              (message) => normalizeIncomingMessage(message),
            );

            setMessages((currentMessages) => {
              const messagesById = new Map(
                currentMessages.map((message) => [message.id, message]),
              );

              for (const message of loadedMessages) {
                messagesById.set(message.id, message);
              }

              return sortMessagesByRecentFirst(
                Array.from(messagesById.values()),
              );
            });
          })
          .catch((error) => {
            console.error(
              'Erro ao sincronizar mensagens da conversa:',
              error,
            );
          });
      }

      setConversations(
        (previous) => {
          const existing =
            previous.find(
              (conversation) =>
                conversation.id ===
                payload.conversationId,
            );

          const lastMessage = {
            ...payload.lastMessage,

            content:
              getLastMessagePreview(
                payload.lastMessage,
              ),

            createdAt:
              normalizeDate(
                payload.lastMessage.createdAt,
              ),
          };

          if (existing) {
            const isCurrentConversation =
              activeConversationIdRef.current ===
              payload.conversationId;

            const isIncomingMessage =
              payload.lastMessage.authorId == null &&
              payload.lastMessage.isFromMe !== true;

            const updatedConversation: Conversation =
            {
              ...existing,

              ...payload.conversation,

              name:
                payload.conversation.contact?.name ??
                existing.name,

              lastMessage,

              unreadCount: isCurrentConversation
                ? 0
                : isIncomingMessage
                  ? (existing.unreadCount ?? 0) + 1
                  : existing.unreadCount ?? 0,
            };

            return [
              updatedConversation,

              ...previous.filter(
                (conversation) =>
                  conversation.id !==
                  payload.conversationId,
              ),
            ];
          }

          const newConversation: Conversation =
          {
            ...payload.conversation,

            name:
              payload.conversation.contact?.name ??
              payload.conversation.name,

            lastMessage,

            unreadCount:
              activeConversationIdRef.current ===
              payload.conversationId
                ? 0
                : payload.lastMessage.authorId == null
                  && payload.lastMessage.isFromMe !== true
                  ? 1
                  : 0,
          };

          return [
            newConversation,
            ...previous,
          ];
        },
      );
    },
    [],
  );

  useEffect(() => {
    refreshSocketAuth();

    socket.connect();

    function handleConnect() {
      console.log(
        'SOCKET CONECTADO:',
        socket.id,
      );

      setIsConnected(true);
    }

    function handleDisconnect() {
      console.log(
        'SOCKET DESCONECTADO',
      );

      setIsConnected(false);

      setOnlineUsers([]);

      setJoinedRoomId(null);
    }

    socket.on(
      'connect',
      handleConnect,
    );

    socket.on(
      'disconnect',
      handleDisconnect,
    );

    setIsConnected(
      socket.connected,
    );

    return () => {
      socket.off(
        'connect',
        handleConnect,
      );

      socket.off(
        'disconnect',
        handleDisconnect,
      );
    };
  }, []);

  useEffect(() => {
    function handleBanned() {
      clearCurrentUser();

      window.location.href = '/login?banned=1';
    }

    socket.on('users:banned', handleBanned);

    return () => {
      socket.off('users:banned', handleBanned);
    };
  }, []);

  useEffect(() => {
    function handleNewMessage(
      rawMessage: IncomingSocketMessage,
    ) {
      console.log(
        'RECEBI chat:new_message:',
        rawMessage,
      );

      const fallbackAuthor =
        rawMessage.authorId
          ? onlineUsers.find(
            (user) =>
              user.id === rawMessage.authorId,
          )
          : undefined;

      const newMessage =
        normalizeIncomingMessage(
          rawMessage,
          fallbackAuthor
            ? {
              id: fallbackAuthor.id,
              name: fallbackAuthor.name,
            }
            : null,
        );

      const activeConversationId =
        activeConversationIdRef.current;

      if (!activeConversationId) {
        return;
      }

      if (
        !newMessage.conversationId ||
        newMessage.conversationId !==
        activeConversationId
      ) {
        console.log(
          'MENSAGEM IGNORADA - conversa diferente da ativa:',
          {
            mensagem:
              newMessage.conversationId,
            ativa:
              activeConversationId,
          },
        );

        return;
      }

      const conversation =
        conversations.find(
          (item) =>
            item.id ===
            newMessage.conversationId,
        );

      const isExternalConversation =
        Boolean(
          conversation?.channelId ??
          rawMessage.channelId,
        );

      const isInternalConversation =
        !isExternalConversation;

      if (
        activeTab === 'internal' &&
        !isInternalConversation
      ) {
        console.log(
          'MENSAGEM EXTERNA IGNORADA NA ABA INTERNA:',
          {
            conversationId:
              newMessage.conversationId,
            channelId:
              rawMessage.channelId,
          },
        );

        return;
      }

      if (
        activeTab === 'external' &&
        !isExternalConversation
      ) {
        console.log(
          'MENSAGEM INTERNA IGNORADA NA ABA EXTERNA:',
          {
            conversationId:
              newMessage.conversationId,
          },
        );

        return;
      }

      setMessages(
        (previousMessages) => {
          const alreadyExists =
            previousMessages.some(
              (message) =>
                message.id ===
                newMessage.id,
            );

          if (alreadyExists) {
            return previousMessages;
          }

          return sortMessagesByRecentFirst([
            newMessage,
            ...previousMessages,
          ]);
        },
      );
    }

    socket.on(
      'chat:new_message',
      handleNewMessage,
    );

    return () => {
      socket.off(
        'chat:new_message',
        handleNewMessage,
      );
    };
  }, [
    activeTab,
    conversations,
  ]);

  useEffect(() => {
    function handleMessageStatusUpdated(payload: {
      conversationId: string;
      messageId: string;
      status: Message['status'];
    }) {
      if (
        payload.conversationId !==
        activeConversationIdRef.current
      ) {
        return;
      }

      setMessages((previousMessages) =>
        previousMessages.map((message) =>
          message.id === payload.messageId
            ? {
                ...message,
                status: payload.status,
              }
            : message,
        ),
      );
    }

    socket.on(
      'chat:message_status_updated',
      handleMessageStatusUpdated,
    );

    return () => {
      socket.off(
        'chat:message_status_updated',
        handleMessageStatusUpdated,
      );
    };
  }, []);

  useEffect(() => {
    function handleMessageDeleted(payload: {
      conversationId: string;
      messageId: string;
      deletedAt?: string | null;
      mode?: 'everyone' | 'me';
    }) {
      if (
        payload.conversationId !==
        activeConversationIdRef.current
      ) {
        return;
      }

      const mode = payload.mode ?? 'everyone';

      setMessages((previousMessages) =>
        previousMessages.map((message) =>
          message.id === payload.messageId
            ? {
                ...message,
                deletedAt: mode === 'everyone' ? (payload.deletedAt ?? null) : null,
                deletedForMe: mode === 'me' ? true : message.deletedForMe,
              }
            : message,
        ),
      );
    }

    socket.on(
      'chat:message_deleted',
      handleMessageDeleted,
    );

    return () => {
      socket.off(
        'chat:message_deleted',
        handleMessageDeleted,
      );
    };
  }, []);

  useEffect(() => {
    function handleMessageEdited(payload: {
      conversationId: string;
      messageId: string;
      content?: string | null;
      editedAt?: string | null;
      interactive?: Message['interactive'];
    }) {
      if (
        payload.conversationId !==
        activeConversationIdRef.current
      ) {
        return;
      }

      setMessages((previousMessages) =>
        previousMessages.map((message) =>
          message.id === payload.messageId
            ? {
                ...message,
                content: payload.content === undefined ? message.content : payload.content,
                editedAt: payload.editedAt ?? message.editedAt,
                interactive: payload.interactive === undefined ? message.interactive : payload.interactive,
              }
            : message,
        ),
      );
    }

    socket.on(
      'chat:message_edited',
      handleMessageEdited,
    );

    return () => {
      socket.off(
        'chat:message_edited',
        handleMessageEdited,
      );
    };
  }, []);

  useEffect(() => {
    function handleMessageReactionUpdated(payload: {
      conversationId: string;
      messageId: string;
      reaction: MessageReaction | null;
    }) {
      if (
        payload.conversationId !==
        activeConversationIdRef.current
      ) {
        return;
      }

      setMessages((previousMessages) =>
        previousMessages.map((message) => {
          if (message.id !== payload.messageId) {
            return message;
          }

          const reactions = message.reactions ?? [];

          if (!payload.reaction) {
            return {
              ...message,
              reactions: reactions.filter(
                (reaction) => reaction.id !== payload.reaction?.id,
              ),
            };
          }

          if (!payload.reaction.emoji) {
            return {
              ...message,
              reactions: reactions.filter(
                (reaction) =>
                  !hasSameReactionOwner(
                    reaction,
                    payload.reaction!,
                  ),
              ),
            };
          }

          const nextReactions = reactions.filter(
            (reaction) =>
              !hasSameReactionOwner(
                reaction,
                payload.reaction!,
              ),
          );

          return {
            ...message,
            reactions: [...nextReactions, payload.reaction],
          };
        }),
      );
    }

    socket.on(
      'chat:message_reaction_updated',
      handleMessageReactionUpdated,
    );

    return () => {
      socket.off(
        'chat:message_reaction_updated',
        handleMessageReactionUpdated,
      );
    };
  }, []);

  useEffect(() => {
    function handleOnlineUsers(
      payload: OnlineUsersPayload,
    ) {
      console.log(
        'USUÁRIOS ONLINE RECEBIDOS:',
        payload,
      );

      const activeConversationId =
        activeConversationIdRef.current;

      if (
        activeConversationId &&
        payload.room !==
        activeConversationId
      ) {
        return;
      }

      setOnlineUsers(
        payload.users,
      );
    }

    socket.on(
      'chat:online_users',
      handleOnlineUsers,
    );

    return () => {
      socket.off(
        'chat:online_users',
        handleOnlineUsers,
      );
    };
  }, []);

  useEffect(() => {
    function handleTypingStart(
      payload: TypingPayload,
    ) {
      const activeConversationId =
        activeConversationIdRef.current;

      if (
        activeConversationId &&
        payload.room !==
        activeConversationId
      ) {
        return;
      }

      setTypingUser(
        payload.authorName ??
        payload.author ??
        'Alguém',
      );
    }

    function handleTypingStop(
      payload: TypingPayload,
    ) {
      const activeConversationId =
        activeConversationIdRef.current;

      if (
        activeConversationId &&
        payload.room !==
        activeConversationId
      ) {
        return;
      }

      setTypingUser(null);
    }

    socket.on(
      'chat:user_typing',
      handleTypingStart,
    );

    socket.on(
      'chat:user_stop_typing',
      handleTypingStop,
    );

    return () => {
      socket.off(
        'chat:user_typing',
        handleTypingStart,
      );

      socket.off(
        'chat:user_stop_typing',
        handleTypingStop,
      );
    };
  }, []);

  useEffect(() => {
    function handleRoomCreated(
      room: Conversation,
    ) {
      console.log(
        'RECEBI chat:room_created:',
        room,
      );

      addConversation(room);
    }

    socket.on(
      'chat:room_created',
      handleRoomCreated,
    );

    return () => {
      socket.off(
        'chat:room_created',
        handleRoomCreated,
      );
    };
  }, [addConversation]);

  useEffect(() => {
    socket.on(
      'chat:conversation_updated',
      updateConversation,
    );

    return () => {
      socket.off(
        'chat:conversation_updated',
        updateConversation,
      );
    };
  }, [updateConversation]);

  useEffect(() => {
    function handleWhatsAppQr(
      payload: WhatsAppQrPayload,
    ) {
      console.log(
        'RECEBI whatsapp:qr:',
        payload,
      );

      setWhatsappChannelId(
        payload.channelId,
      );

      setWhatsappQr(
        payload.qrCode,
      );

      setWhatsappStatus(
        'connecting',
      );
    }

    socket.on(
      'whatsapp:qr',
      handleWhatsAppQr,
    );

    return () => {
      socket.off(
        'whatsapp:qr',
        handleWhatsAppQr,
      );
    };
  }, []);

  useEffect(() => {
    function handleWhatsAppConnection(
      payload: WhatsAppConnectionPayload,
    ) {
      console.log(
        'RECEBI whatsapp:connection:',
        payload,
      );

      setWhatsappChannelId(
        payload.channelId,
      );

      setWhatsappStatus(
        payload.status,
      );

      if (
        payload.status === 'connected'
      ) {
        setWhatsappQr(null);
      }
    }

    socket.on(
      'whatsapp:connection',
      handleWhatsAppConnection,
    );

    return () => {
      socket.off(
        'whatsapp:connection',
        handleWhatsAppConnection,
      );
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    async function loadConversations() {
      try {
        const apiConversations =
          await getConversations();

        if (isCancelled) {
          return;
        }

        setConversations(
          apiConversations,
        );

        setActiveConversation(
          apiConversations[0] ??
          null,
        );

        setIsUsingMockData(
          false,
        );
      } catch (error) {
        console.error(
          'Erro ao carregar conversations:',
          error,
        );

        if (isCancelled) {
          return;
        }

        setConversations([]);

        setActiveConversation(
          null,
        );

        setMessages([]);

        setOnlineUsers([]);

        setJoinedRoomId(null);

        setIsUsingMockData(
          false,
        );
      }
    }

    void loadConversations();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeConversation) {
      activeConversationIdRef.current =
        null;

      setMessages([]);

      setOnlineUsers([]);

      setTypingUser(null);

      setJoinedRoomId(null);

      return;
    }

    if (!isConnected) {
      return;
    }

    let isCancelled = false;

    const roomId =
      activeConversation.id;

    activeConversationIdRef.current =
      roomId;

    setJoinedRoomId(null);

    setMessages([]);

    setOnlineUsers([]);

    setTypingUser(null);

    setIsLoadingMessages(
      true,
    );

    const previousRoom =
      previousRoomRef.current;

    if (
      previousRoom &&
      previousRoom !== roomId
    ) {
      socket.emit(
        'chat:leave_room',
        {
          room: previousRoom,
        },
      );
    }

    previousRoomRef.current =
      roomId;

    socket.emit(
      'chat:join_room',
      {
        room: roomId,
      },
      (
        ack?: SocketAckResponse,
      ) => {
        console.log(
          'ACK join_room:',
          ack,
        );

        if (isCancelled) {
          return;
        }

        if (ack?.success) {
          setJoinedRoomId(
            roomId,
          );

          return;
        }

        setJoinedRoomId(null);

        if (
          ack &&
          !ack.success
        ) {
          console.warn(
            ack.message,
          );
        }
      },
    );

    async function loadMessages() {
      try {
        const apiMessages =
          await getConversationMessages(
            roomId,
          );

        if (isCancelled) {
          return;
        }

        if (
          activeConversationIdRef.current !==
          roomId
        ) {
          return;
        }

        const loadedMessages = apiMessages.map(
          (message) => normalizeIncomingMessage(message),
        );

        setMessages((currentMessages) => {
          const messagesById = new Map(
            currentMessages.map((message) => [message.id, message]),
          );

          for (const message of loadedMessages) {
            messagesById.set(message.id, message);
          }

          return sortMessagesByRecentFirst(
            Array.from(messagesById.values()),
          );
        });

        setIsUsingMockData(
          false,
        );
      } catch (error) {
        console.error(
          'Erro ao carregar mensagens:',
          error,
        );

        if (isCancelled) {
          return;
        }

        setMessages([]);

        setIsUsingMockData(
          false,
        );
      } finally {
        if (!isCancelled) {
          setIsLoadingMessages(
            false,
          );
        }
      }
    }

    void loadMessages();

    return () => {
      isCancelled = true;
    };
  }, [
    activeConversation?.id,
    isConnected,
  ]);

  useEffect(() => {
    let cancelled = false;

    async function loadTelegramChannel() {
      try {
        const channels = await getChannels();
        const telegramChannel = channels.find(
          (channel: any) => channel.type === 'TELEGRAM',
        );

        if (cancelled) {
          return;
        }

        setTelegramChannelId(telegramChannel?.id ?? null);
        if (telegramChannel) {
          const status = await getChannelStatus(telegramChannel.id);
          setTelegramChannelId(telegramChannel.id);
          setTelegramStatus(
            status.status === 'CONNECTED'
              ? 'connected'
              : status.status === 'CONNECTING'
                ? 'connecting'
                : 'disconnected',
          );
          setTelegramQr(status.qrCode?.loginUrl ?? null);
        }
      } catch (error) {
        console.error('Erro ao carregar Telegram:', error);
      }
    }

    void loadTelegramChannel();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!telegramChannelId || telegramStatus !== 'connecting') {
      return;
    }

    const channelId = telegramChannelId;
    let cancelled = false;

    async function pollTelegramStatus() {
      try {
        const status = await getChannelStatus(channelId);

        if (cancelled) {
          return;
        }

        setTelegramQr(status.qrCode?.loginUrl ?? null);

        if (status.status === 'CONNECTED') {
          setTelegramStatus('connected');
        }
      } catch (error) {
        console.error('Erro ao consultar status Telegram:', error);
      }
    }

    void pollTelegramStatus();
    const intervalId = window.setInterval(() => {
      void pollTelegramStatus();
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [telegramChannelId, telegramStatus]);

  useEffect(() => {
    let cancelled = false;

    async function loadWhatsAppStatus() {
      try {
        const channels =
          await getChannels();

        if (cancelled) {
          return;
        }

        const whatsappChannel =
          channels.find(
            (channel: any) =>
              channel.type === 'WHATSAPP',
          );

        if (!whatsappChannel) {
          setWhatsappChannelId(
            null,
          );

          setWhatsappStatus(
            'disconnected',
          );

          setWhatsappQr(
            null,
          );

          return;
        }

        const status =
          await getChannelStatus(
            whatsappChannel.id,
          );

        if (cancelled) {
          return;
        }

        console.log(
          'STATUS INICIAL WHATSAPP:',
          status,
        );

        setWhatsappChannelId(
          status.channelId,
        );

        if (
          status.status ===
          'CONNECTED'
        ) {
          setWhatsappStatus(
            'connected',
          );

          setWhatsappQr(
            null,
          );

          return;
        }

        if (
          status.status ===
          'CONNECTING'
        ) {
          setWhatsappStatus(
            'connecting',
          );

          setWhatsappQr(
            status.qrCode ??
            null,
          );

          return;
        }

        setWhatsappStatus(
          'disconnected',
        );

        setWhatsappQr(
          null,
        );
      } catch (error) {
        console.error(
          'Erro ao carregar status do WhatsApp:',
          error,
        );
      }
    }

    void loadWhatsAppStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectConversation =
    useCallback(
      (
        conversation: Conversation,
      ) => {
        if (
          conversation.id ===
          activeConversation?.id
        ) {
          return;
        }

        setConversations((previous) =>
          previous.map((item) =>
            item.id === conversation.id
              ? { ...item, unreadCount: 0 }
              : item,
          ),
        );

        setActiveConversation({
          ...conversation,
          unreadCount: 0,
        });
      },
      [
        activeConversation?.id,
      ],
    );

  const sendMessage =
  useCallback(
    (
      content: string,
      replyToMessageId: string | null = null,
    ) => {
      if (!activeConversation) {
        return false;
      }

      if (!currentUser) {
        return false;
      }

      const conversationId =
        activeConversation.id;

      if (!socket.connected) {
        console.warn(
          'Mensagem não enviada: o socket não está conectado.',
          {
            joinedRoomId,
            activeConversationId:
              conversationId,
            socketConnected:
              socket.connected,
          },
        );

        return false;
      }

      const trimmedContent =
        content.trim();

      if (!trimmedContent) {
        return false;
      }

      socket.emit(
        'chat:send_message',
        {
          room:
            conversationId,

          content:
            trimmedContent,

          replyToMessageId:
            replyToMessageId,
        },
        (
          ack?: SocketAckResponse,
        ) => {
          console.log(
            'ACK send_message:',
            ack,
          );

          if (
            ack &&
            !ack.success
          ) {
            console.warn(
              ack.message,
            );

            return;
          }

          const sentMessage = ack?.data as
            | IncomingSocketMessage
            | undefined;

          if (sentMessage) {
            const normalizedMessage =
              normalizeIncomingMessage(sentMessage);

            setMessages((previousMessages) => {
              if (
                previousMessages.some(
                  (message) => message.id === normalizedMessage.id,
                )
              ) {
                return previousMessages;
              }

              return sortMessagesByRecentFirst([
                normalizedMessage,
                ...previousMessages,
              ]);
            });
          }
        },
      );

      return true;
    },
    [
      activeConversation?.id,
      activeConversation,
      currentUser,
      joinedRoomId,
    ],
  );

  const sendAttachment =
    useCallback(
      async (
        file: File,
      ) => {
        if (!activeConversation) {
          return;
        }

        if (
          joinedRoomId !==
          activeConversation.id
        ) {
          console.warn(
            'Ainda não entrou na sala atual para enviar o anexo:',
            {
              joinedRoomId,

              activeConversationId:
                activeConversation.id,
            },
          );

          return;
        }

        try {
          const uploaded = await uploadAttachmentRequest(
            activeConversation.id,
            file,
          );

          const normalizedMessage = normalizeIncomingMessage({
            id: uploaded.id,
            tenantId: uploaded.tenantId,
            conversationId: uploaded.conversationId,
            channelId: uploaded.channelId,
            authorId: uploaded.authorId,
            isFromMe: uploaded.isFromMe ?? true,
            author: uploaded.author,
            contact: uploaded.contact,
            type: uploaded.type,
            status: uploaded.status ?? 'SENT',
            content: uploaded.content,
            fileUrl: uploaded.fileUrl,
            fileName: uploaded.fileName,
            mimeType: uploaded.mimeType,
            fileSize: uploaded.fileSize,
            audioDuration: uploaded.audioDuration,
            videoDuration: uploaded.videoDuration,
            createdAt: uploaded.createdAt,
          });

          setMessages((previousMessages) => {
            if (
              previousMessages.some(
                (message) => message.id === normalizedMessage.id,
              )
            ) {
              return previousMessages;
            }

            return sortMessagesByRecentFirst([
              normalizedMessage,
              ...previousMessages,
            ]);
          });
        } catch (error) {
          console.error(
            'Erro ao enviar anexo:',
            error,
          );
        }
      },
      [
        activeConversation?.id,
        joinedRoomId,
      ],
    );

  const createNewConversation =
    useCallback(
      async (
        name: string,
      ) => {
        const trimmedName =
          name.trim();

        if (!trimmedName) {
          return;
        }

        try {
          const conversation =
            await createConversation(
              trimmedName,
            );

          setConversations(
            (previous) => {
              const alreadyExists =
                previous.some(
                  (item) =>
                    item.id ===
                    conversation.id,
                );

              if (
                alreadyExists
              ) {
                return previous;
              }

              return [
                conversation,
                ...previous,
              ];
            },
          );

          setActiveConversation(
            conversation,
          );

          setMessages([]);

          setOnlineUsers([]);

          setTypingUser(null);

          setJoinedRoomId(null);

          setIsUsingMockData(
            false,
          );
        } catch (error) {
          console.error(
            'Erro ao criar conversation:',
            error,
          );
        }
      },
      [],
    );

  const sendReaction = useCallback(
    (message: Message, emoji: string) => {
      socket.emit('chat:send_reaction', {
        messageId: message.id,
        emoji,
      });
    },
    [],
  );

  const deleteMessage = useCallback(
    (message: Message, mode: 'everyone' | 'me' = 'everyone') => {
      socket.emit('chat:delete_message', {
        messageId: message.id,
        mode,
      });
    },
    [],
  );

  const editMessage = useCallback(
    (message: Message, content: string) => {
      socket.emit('chat:edit_message', {
        messageId: message.id,
        content,
      });
    },
    [],
  );

  const startTyping =
    useCallback(() => {
      if (!activeConversation) {
        return;
      }

      if (!currentUser) {
        return;
      }

      if (
        joinedRoomId !==
        activeConversation.id
      ) {
        return;
      }

      socket.emit(
        'chat:typing_start',
        {
          room:
            activeConversation.id,
        },
      );
    }, [
      activeConversation?.id,
      currentUser,
      joinedRoomId,
    ]);

  const stopTyping =
    useCallback(() => {
      if (!activeConversation) {
        return;
      }

      if (!currentUser) {
        return;
      }

      if (
        joinedRoomId !==
        activeConversation.id
      ) {
        return;
      }

      socket.emit(
        'chat:typing_stop',
        {
          room:
            activeConversation.id,
        },
      );
    }, [
      activeConversation?.id,
      currentUser,
      joinedRoomId,
    ]);

  const connectWhatsApp =
    useCallback(
      async () => {
        if (!whatsappChannelId) {
          console.warn(
            'Nenhum canal WhatsApp encontrado.',
          );

          return;
        }

        try {
          setWhatsappStatus(
            'connecting',
          );

          setWhatsappQr(
            null,
          );

          await connectChannel(
            whatsappChannelId,
          );
        } catch (error) {
          console.error(
            'Erro ao conectar WhatsApp:',
            error,
          );

          setWhatsappStatus(
            'disconnected',
          );
        }
      },
      [whatsappChannelId],
    );

  const disconnectWhatsApp =
    useCallback(
      async () => {
        if (!whatsappChannelId) {
          console.warn(
            'Nenhum canal WhatsApp encontrado.',
          );

          return;
        }

        try {
          await disconnectChannel(
            whatsappChannelId,
          );

          setWhatsappStatus(
            'disconnected',
          );

          setWhatsappQr(
            null,
          );
        } catch (error) {
          console.error(
            'Erro ao desconectar WhatsApp:',
            error,
          );
        }
      },
      [whatsappChannelId],
    );

  const setupTelegram = useCallback(
    async (data: {
      name: string;
    }) => {
      const channel = await createChannel({
        name: data.name,
        type: 'TELEGRAM',
        settings: {},
      });

      await connectChannel(channel.id);
      setTelegramChannelId(channel.id);
      setTelegramStatus('connecting');
    },
    [],
  );

  const setupWhatsApp = useCallback(
    async (data: {
      name: string;
    }) => {
      const channel = await createChannel({
        name: data.name,
        type: 'WHATSAPP',
        settings: {},
      });

      await connectChannel(channel.id);
      setWhatsappChannelId(channel.id);
      setWhatsappStatus('connecting');
    },
    [],
  );

  const connectTelegram = useCallback(async () => {
    if (!telegramChannelId) {
      return;
    }

    await connectChannel(telegramChannelId);
    setTelegramStatus('connecting');
  }, [telegramChannelId]);

  const disconnectTelegram = useCallback(async () => {
    if (!telegramChannelId) {
      return;
    }

    await disconnectChannel(telegramChannelId);
    setTelegramStatus('disconnected');
    setTelegramQr(null);
  }, [telegramChannelId]);

  const logout =
    useCallback(() => {
      clearCurrentUser();

      activeConversationIdRef.current =
        null;

      previousRoomRef.current =
        null;

      setConversations([]);

      setActiveConversation(
        null,
      );

      setMessages([]);

      setOnlineUsers([]);

      setTypingUser(null);

      setIsConnected(false);

      setJoinedRoomId(null);

      setWhatsappQr(
        null,
      );

      setWhatsappStatus(
        'disconnected',
      );

      setWhatsappChannelId(
        null,
      );

      setTelegramChannelId(null);

      setTelegramStatus('disconnected');
      setTelegramQr(null);

      window.location.href =
        '/login';
    }, []);

  return {
    conversations,

    activeConversation,

    activeParticipants,

    onlineUsers,

    messages,

    isConnected,

    isLoadingMessages,

    isUsingMockData,

    typingUser,

    joinedRoomId,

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

    createNewConversation,

    startTyping,

    stopTyping,

    sendAttachment,

    logout,
  };
}
