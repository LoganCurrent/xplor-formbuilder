import authAxios from './AuthAxios';
import type {
  ExcludeContactPayload,
  ExcludeContactResponse,
  GetContactMessagesResponse,
  GetThreadsResponse,
  GetUnreadThreadsParams,
  MarkThreadAsUnreadResponse,
  SendContactMessagePayload,
  SendContactMessageResponse,
} from './types/messages.api.types';

export async function getContactMessages(
  contactId: number | string,
  limit?: number,
  offset?: number,
  phone?: string
) {
  if (String(contactId) === 'new-message') {
    return { conversation: [] };
  }

  const response = await authAxios.get<GetContactMessagesResponse>(
    `messages/${contactId}`,
    {
      params: {
        limit: limit ? limit : undefined,
        offset: offset ? offset : undefined,
        phone: phone ? phone : undefined,
      },
    }
  );
  return response.data;
}

export async function sendContactMessage(payload: SendContactMessagePayload) {
  const response = await authAxios.post<SendContactMessageResponse>(
    'messages',
    payload
  );
  return response.data;
}

export async function excludeContact(payload: ExcludeContactPayload) {
  const response = await authAxios.post<ExcludeContactResponse>(
    'messages/exclude',
    payload
  );
  return response.data;
}

export async function getThreads(
  search?: string,
  limit?: number,
  offset?: number
) {
  const response = await authAxios.get<GetThreadsResponse>('messages', {
    params: {
      search: search ? search : undefined,
      limit: limit ? limit : undefined,
      offset: offset ? offset : undefined,
    },
  });
  return response.data;
}

export async function getUnreadThreads({
  limit,
  offset,
  is_read = false,
  search,
}: GetUnreadThreadsParams) {
  const response = await authAxios.get<GetThreadsResponse>('messages', {
    params: {
      limit: limit,
      offset: offset ? offset : undefined,
      is_read: is_read ? is_read : false,
      search: search ? search : undefined,
    },
  });
  return response.data;
}

export async function markThreadAsUnread(threadId: number | string) {
  const response = await authAxios.post<MarkThreadAsUnreadResponse>(
    `messages/${threadId}/unread`
  );
  return response.data;
}
