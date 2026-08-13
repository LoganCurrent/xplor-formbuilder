import type { ResponseMessage } from './accounts.integrations.api.types';

export interface SegmentUsageItem {
  uuid: string;
  name: string;
  [key: string]: unknown;
}

export interface CheckSegmentUsageResponse {
  has_usage: boolean;
  segments_usage: SegmentUsageItem[];
}

export interface SyncSegmentPayload {
  sync_type: string;
  child_account_ids?: number[];
}

export interface SyncSegmentResponse extends ResponseMessage {}

export interface SyncTargetAccount {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface GetSyncTargetAccountsResponse {
  child_accounts: SyncTargetAccount[];
  total: number;
}

export interface GetSyncTargetAccountsParams {
  limit?: number;
  offset?: number;
  search?: string;
  sort?: string;
  all?: boolean;
}

export interface PaginationMetadata {
  total: number;
  offset: number;
  [key: string]: unknown;
}

export interface GetSyncedAccountsResponse {
  child_accounts: SyncTargetAccount[];
  pagination: PaginationMetadata;
}

export interface AggregatedMetrics {
  email_subscribed_count: number;
  sms_optin_count: number;
  contacts_count: number;
  [key: string]: unknown;
}

export interface Segment {
  uuid: string;
  name: string;
  [key: string]: unknown;
}

export interface GetHQSegmentsResponse {
  hq_synced_segments: Segment[];
  hq_only_segments: Segment[];
}

export interface SyncSegmentGroupPayload {
  sync_type: string;
  sync_scope: string;
  child_account_ids?: number[];
}

export interface SyncSegmentGroupResponse extends ResponseMessage {}
