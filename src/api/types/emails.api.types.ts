import type {
  ResponseMessage,
  PaginatedMetadata,
} from './accounts.integrations.api.types';

export interface EmailBody {
  children: unknown[];
  [key: string]: unknown;
}

export interface Email {
  id: number | string;
  name?: string;
  updated_at?: string;
  type: 'rich' | 'full';
  body: EmailBody | string;
  subject: string;
  recipients: unknown[];
  exclusions: unknown[];
  recipients_lists: unknown[];
  exclusions_lists: unknown[];
  pre_header: string;
  from_name: string;
  from_address: string;
  replyto_address: string;
  [key: string]: unknown;
}

export interface GetEmailResponse {
  email: Email;
}

export interface PutEmailPayload {
  scheduled?: boolean;
  subject?: string;
  pre_header?: string;
  from_name?: string;
  from_address?: number | string;
  replyto_address?: string;
  recipients_lists?: unknown[] | null;
  exclusions_lists?: unknown[] | null;
  body?: EmailBody | string;
  [key: string]: unknown;
}

export interface PutEmailResponse extends ResponseMessage {
  updated_at: string;
  payload?: {
    from_address: string;
    from_name: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface GetEmailPreviewResponse {
  html: string;
}

export interface SendTestEmailPayload {
  emails: string;
}

export interface SendTestEmailResponse extends ResponseMessage {}

export interface EmailEditorSection {
  id: number | string;
  name: string;
  uuid?: string;
  [key: string]: unknown;
}

export interface GetEmailEditorSectionsResponse {
  sections: EmailEditorSection[];
}

export interface EmailEditorBlock {
  uuid: string;
  [key: string]: unknown;
}

export interface GetBlocksForSectionResponse {
  blocks: EmailEditorBlock[];
  [key: string]: unknown;
}

export interface SaveFooterPayload {
  footer: unknown[];
  [key: string]: unknown;
}

export interface SaveFooterResponse extends ResponseMessage {}

export interface EmailPerformanceStats {
  opens?: number;
  clicks?: number;
  [key: string]: unknown;
}

export interface EmailPerformanceResponse {
  stats: EmailPerformanceStats;
}

export interface EmailPerformanceContact {
  [key: string]: unknown;
}

export interface EmailPerformanceContactsResponse extends PaginatedMetadata {
  contacts: EmailPerformanceContact[];
  [key: string]: unknown;
}
