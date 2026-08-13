import type {
  PaginatedMetadata,
  ResponseMessage,
} from './accounts.integrations.api.types';

export interface SendContactMessagePayload {
  contact_id: number | string;
  body: string;
  original_message_sid?: string;
  resend?: boolean;
}

export interface ExcludeContactPayload {
  contact_id: number | string;
}

export interface Message {
  id?: number;
  sid?: string;
  body: string;
  from?: string;
  to?: string;
  direction?: string;
  status?: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface GetContactMessagesResponse {
  conversation: Message[];
}

export interface Thread {
  contact_id?: number | string;
  is_unknown_contact?: boolean;
  isNewMessage?: boolean;
  [key: string]: unknown;
}

export interface GetThreadsMetadata extends PaginatedMetadata {
  total_count?: number;
  unread_count?: number;
  page_count?: number;
}

export interface GetThreadsResponse {
  threads: Record<string, Thread>;
  unread?: string[];
  metadata?: GetThreadsMetadata;
}

export interface GetUnreadThreadsParams {
  limit: number;
  offset?: number;
  is_read?: boolean;
  search?: string;
}

/** POST /messages success body. `message_id` is present when T2 is deployed. */
export interface SendContactMessageResponse extends ResponseMessage {
  message_id?: string | number;
}

export type ExcludeContactResponse = ResponseMessage;

export type MarkThreadAsUnreadResponse = ResponseMessage;
