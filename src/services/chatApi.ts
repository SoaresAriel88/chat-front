import type {
  Conversation,
  Message,
  MessageStatus,
} from '../types/chat';

import { api } from './api';

type UploadAttachmentResponse = {
  id: string;

  tenantId: string;

  conversationId: string;

  authorId: string;

  type:
    | 'IMAGE'
    | 'VIDEO'
    | 'FILE'
    | 'AUDIO'
    | 'STICKER';

  status?: MessageStatus;

  content: string | null;

  fileUrl: string | null;

  fileName: string | null;

  mimeType: string | null;

  fileSize: number | null;

  audioDuration: number | null;

  videoDuration: number | null;

  createdAt: string;

  channelId?: string | null;

  isFromMe?: boolean;

  author?: {
    id: string;
    name: string;
  } | null;

  contact?: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
};

export async function getConversations(): Promise<
  Conversation[]
> {
  const response =
    await api.get<Conversation[]>(
      '/conversations',
    );

  return response.data;
}

export async function getConversationMessages(
  conversationId: string,
): Promise<Message[]> {
  const response =
    await api.get<Message[]>(
      `/conversations/${conversationId}/messages`,
    );

  return response.data;
}

export async function createConversation(
  name: string,
): Promise<Conversation> {
  const response =
    await api.post<Conversation>(
      '/conversations',
      {
        name,
      },
    );

  return response.data;
}

export async function uploadAttachment(
  conversationId: string,
  file: File,
): Promise<UploadAttachmentResponse> {
  const formData =
    new FormData();

  formData.append(
    'file',
    file,
  );

  const response =
    await api.post<UploadAttachmentResponse>(
      `/chat/conversations/${conversationId}/attachments`,
      formData,
    );

  return response.data;
}

export async function getChannels() {
  const response = await api.get('/channels');

  return response.data;
}

export async function createChannel(data: {
  name: string;
  type: 'TELEGRAM' | 'WHATSAPP';
  settings?: {
    apiId?: number;
    apiHash?: string;
  };
}) {
  const response = await api.post('/channels', data);

  return response.data;
}

export async function getChannelStatus(
  channelId: string,
) {
  const response = await api.get(
    `/channels/${channelId}/status`,
  );

  return response.data;
}

export async function connectChannel(
  channelId: string,
) {
  const response = await api.post(
    `/channels/${channelId}/connect`,
  );

  return response.data;
}
export async function disconnectChannel(
  channelId: string,
) {
  const response = await api.post(
    `/channels/${channelId}/disconnect`,
  );

  return response.data;
}