import type { ResponseMessage } from './accounts.integrations.api.types';

export interface CampaignMetadata {
  order?: number;
  contacts_expire?: boolean;
  contacts_expire_days?: number | null;
  reentry?: boolean;
  reentry_days?: number;
  day_lookup?: boolean;
  [key: string]: unknown;
}

export interface Campaign {
  id: number;
  uuid: string;
  name: string;
  account_id?: number;
  no_entry_rule?: number;
  no_goals?: number;
  no_exit_rule?: number;
  metadata?: CampaignMetadata;
  paused_at?: string | null;
  turned_on_at?: string | null;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  description?: string | null;
  is_archived?: number;
  rule_id?: number;
  enrollment_rule?: Record<string, unknown>;
  goals?: unknown[];
  total_goal?: number;
  skipped?: number;
  sync_type?: string | null;
  [key: string]: unknown;
}

export interface GetCampaignResponse {
  campaign: Campaign;
}

export interface GetCampaignParams {
  include?: string | number | null;
}

export interface RestoreInCampaignPayload {
  contact_ids: number[];
  campaign_id: number;
  [key: string]: unknown;
}

export interface GetAutomationConversionNumResponse {
  daily_goal_total: number;
}

export interface GetActiveCampaignsNumResponse {
  active_campaigns_count: number;
  count?: number;
}

export interface GetAutoSentItemsTodayNumResponse {
  emails: number;
  sms: number;
}

export interface MassAddToCampaignPayload {
  campaign_id: number;
  contact_ids?: number[];
  list_id?: number;
  [key: string]: unknown;
}

export interface CreateCampaignPayload {
  name: string;
  [key: string]: unknown;
}

export interface CreateCampaignResponse extends ResponseMessage {
  campaign?: Campaign;
}

export interface ManualEnrollPayload {
  campaign_id: number;
  contact_id?: number;
  [key: string]: unknown;
}

export interface UploadContactsCampaignPayload {
  campaign_id: number;
  contacts?: unknown[];
  [key: string]: unknown;
}

export interface UpdateCampaignPayload {
  name?: string;
  description?: string;
  no_goals?: boolean;
  reentry?: boolean;
  reentry_days?: number;
  contacts_expire?: boolean;
  expiration_days?: number | null;
  [key: string]: unknown;
}

export interface UpdateCampaignOrderPayload {
  page: number;
  order: Record<string, number>;
  [key: string]: unknown;
}

export interface UpdateCampaignOrderInCampaignFolderPayload {
  folderId: number;
  order: number[];
}

export interface ReplicateAccountPayload {
  source_account_id: number;
  target_account_id: number;
  [key: string]: unknown;
}

export interface CreateCampaignItemPayload {
  campaign_id: number;
  type?: string;
  [key: string]: unknown;
}

export interface CampaignItem {
  id: number;
  uuid: string;
  name?: string;
  type?: string;
  [key: string]: unknown;
}

export interface GetCampaignItemResponse {
  campaign_item: CampaignItem;
}

export interface GetCampaignItemsResponse {
  items: CampaignItem[];
}

export interface UpdateCampaignItemPayload {
  name?: string;
  [key: string]: unknown;
}

export interface CampaignContact {
  id: number;
  uuid: string;
  email: string;
  first_name?: string;
  last_name?: string;
  unsubscribed_at?: string | null;
  unsubscribed_sms_at?: string | null;
  enrolled_at?: string;
  goal_name?: string;
  [key: string]: unknown;
}

export interface PaginatedCampaignContacts {
  current_page: number;
  data: CampaignContact[];
  first_page_url?: string;
  from?: number;
  last_page: number;
  last_page_url?: string;
  next_page_url?: string | null;
  path?: string;
  per_page: number;
  prev_page_url?: string | null;
  to?: number;
  total: number;
}

export interface GetCampaignContactsResponse {
  contacts: PaginatedCampaignContacts;
}

export interface DeleteContactsFromCampaignPayload {
  contact_ids: number[];
  [key: string]: unknown;
}

export interface CampaignDebugBufferEntry {
  uuid: string;
  email: string;
  created_at: string;
  id_buffer: number;
  dev_condition_version?: number;
  dev_condition_total?: number;
  [key: string]: unknown;
}

export interface CampaignDebugResponse {
  buffer: {
    data: CampaignDebugBufferEntry[];
    total: number;
    per_page: number;
  };
}

export interface CampaignDebugPayload {
  campaign_id: number;
}

export type CampaignRunAutoItemsType =
  | 'campaign-items'
  | 'auto-emails'
  | 'auto-sms'
  | 'items-behavior';

export interface GetCampaignTemplatesResponse {
  templates: unknown[];
}

export interface GetCampaignTemplateResponse {
  template: Record<string, unknown>;
}

export interface ReplicateCampaignPayload {
  campaign_id: number;
  target_account_id: number;
}

export interface GetCampaignsSmallResponse {
  campaigns: Pick<Campaign, 'id' | 'uuid' | 'name'>[];
}

export interface CampaignFolder {
  id: number;
  name: string;
  count?: number;
  sync_all_child_accounts?: boolean;
  [key: string]: unknown;
}

export interface GetCampaignFoldersResponse {
  folders: CampaignFolder[];
}

export interface CreateCampaignFolderPayload {
  name: string;
  sync_all_child_accounts?: boolean;
}

export interface UpdateCampaignFolderPayload {
  name?: string;
  sync_all_child_accounts?: boolean;
  [key: string]: unknown;
}

export interface GetCampaignFolderResponse {
  campaigns: Campaign[];
}

export interface LinkCampaignToGroupPayload {
  campaign_id: number;
  folder_id: number;
  [key: string]: unknown;
}

export interface UnlinkCampaignToGroupPayload {
  campaign_id: number;
  folder_id: number;
  [key: string]: unknown;
}

export interface SyncCampaignFolderPayload {
  [key: string]: unknown;
}

export interface PushToFranchiseesPayload {
  campaign_id: number;
  [key: string]: unknown;
}

export interface SyncChangesCampaignsPayload {
  campaign_ids: number[];
  [key: string]: unknown;
}

export interface ExportCampaignDataPayload {
  campaign_id: number;
  export_type: string;
  [key: string]: unknown;
}

export interface CampaignPauseAllPayload {
  campaign_ids: number[];
  [key: string]: unknown;
}

export interface UnarchiveCampaignsPayload {
  campaign_id: number[];
}

export interface SyncChildCampaignV2Payload {
  [key: string]: unknown;
}

export interface AllowReenterPayload {
  contact_ids: number[];
  campaign_id: number | string;
}

export interface AggregatedStatsTotals {
  all_time_enrollments: number;
  in_campaign: number;
  total_goal: number;
  total_alternative_exit: number;
  skipped?: number;
  [key: string]: unknown;
}

export interface GetAggregatedStatsResponse {
  campaign?: Pick<Campaign, 'id' | 'name'>;
  totals: AggregatedStatsTotals;
}

export interface PaginatedListParams {
  page?: number;
  limit?: number;
  query?: string;
  search?: string;
  sortOrder?: string | null;
  sortField?: string | null;
}

export interface GetAutomationConversionsCountResponse {
  data: unknown[];
  meta?: PaginatedMetadata;
}

export interface GetChildAccountsDailyAutomationConversionsTotalSumResponse {
  total: number;
}

export interface GetSyncedAutomationsWithChildAccountsResponse {
  data: unknown[];
  meta?: PaginatedMetadata;
}

export interface GetSyncedAutomationsWithChildAccountsCountResponse {
  count: number;
}

export interface PaginatedMetadata {
  total: number;
  limit?: number;
  current_page?: number;
  last_page?: number;
}

export type CampaignMutationResponse = ResponseMessage;

export interface RefreshEntryRuleProductNamesResponse {
  updated: boolean;
  message: string;
  rule: string | null;
}
