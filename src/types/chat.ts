export type User = {
  id: string;
  tenantId: string;
  name: string;
  email?: string;
  avatar?: string;
  isAdmin?: boolean;
  status?: 'online' | 'offline' | 'away';
};

export type MessageAuthor = {
  id: string;
  name: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'away';
};

export type ConversationContact = {
  id: string;
  name: string;
  avatarUrl?: string | null;
};

export type MessageType =
  | 'TEXT'
  | 'IMAGE'
  | 'FILE'
  | 'AUDIO'
  | 'VIDEO'
  | 'STICKER';

export type MessageStatus =
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'ERROR';

export type MessageReaction = {
  id: string;
  emoji: string;
  contactId: string | null;
  authorId: string | null;

};

export type Conversation = {
  id: string;
  tenantId: string;
  name: string;
  channelId?: string | null;
  description?: string;
  updatedAt?: string;
  unreadCount?: number;
  participants?: User[];
  contact?: ConversationContact | null;
  group?: {
    id: string;
    name: string | null;
    avatarUrl?: string | null;
  } | null;

  lastMessage?: {
    id: string;
    type: MessageType;
    content: string | null;
    createdAt?: string;
    authorId: string | null;
  };
};

export type MessageReply = {
  id: string;
  type: MessageType;
  content: string | null;
  fileName?: string | null;
  authorName?: string | null;
  authorId?: string | null;
  conversationId?: string | null;
  tenantId?: string | null;
  createdAt?: string | null;
  author?: {
    id: string;
    name: string;
    status?: 'online' | 'offline' | 'away';
    avatar?: string;
  } | null;
  contact?: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
};

export type Message = {
  interactive?: { buttons: { id: string; label: string; kind: string }[]; selectedId?: string } | null;
  id: string;
  tenantId: string;
  conversationId: string;
  authorId: string | null;

  isFromMe?: boolean;

  deletedAt?: string | null;

  deletedForMe?: boolean;

  editedAt?: string | null;

  type: MessageType;
  status?: MessageStatus;
  reactions?: MessageReaction[];

  content: string | null;

  fileUrl: string | null;
  fileName: string | null;
  mimeType: string | null;
  fileSize: number | null;

  audioDuration: number | null;
  videoDuration: number | null;

  createdAt: string;

  author?: {
    id: string;
    name: string;
    status?: 'online' | 'offline' | 'away';
    avatar?: string;
  } | null;

  contact?: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;

  replyTo?: MessageReply | null;
  reply?: MessageReply | null;
  replyToMessage?: MessageReply | null;
};

export type SendMessagePayload = {
  room: string;
  content: string;
};

export type JoinRoomPayload = {
  room: string;
};

export type SocketAckResponse = {
  success: boolean;
  message: string;

  data?: unknown;

  room?: {
    id: string;
    tenantId: string;
    name: string;
  };
};