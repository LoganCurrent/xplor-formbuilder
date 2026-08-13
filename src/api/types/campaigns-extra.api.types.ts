import type { ResponseMessage } from './accounts.integrations.api.types';

export type CampaignsQueryParams = Record<string, string | number | undefined>;

export interface CampaignListItem {
  id: number;
  uuid: string;
  name: string;
  is_archived?: number;
  [key: string]: unknown;
}

export interface CampaignsPagination {
  total?: number;
  last_page?: number;
  [key: string]: unknown;
}

export interface GetAllCampaignsResponse {
  campaigns: CampaignListItem[];
  pagination?: CampaignsPagination;
}

export interface CampaignTemplateAccessGroup {
  group_id: number;
  group_name: string;
  account_id?: number;
  checked?: boolean;
  [key: string]: unknown;
}

export interface GetCampaignTemplateGroupResponse {
  available_groups: CampaignTemplateAccessGroup[];
  current_access_groups: CampaignTemplateAccessGroup[];
}

export interface UpdateCampaignTemplateGroupPayload {
  campaign_template_access_group_ids: number[];
}

export interface SaveCampaignTemplatePayload {
  campaign_id: string;
  email_purpose_id: string | number;
  email_suite_id: string | number;
  name: string;
  description: string;
  group_id: string | number;
}

export interface SaveCampaignTemplateAllPayload {
  group_id: number[];
  account_id: number;
}

export type UpdateCampaignTemplateGroupResponse = ResponseMessage;
export type SaveCampaignTemplateResponse = ResponseMessage;
export type SaveCampaignTemplateAllResponse = ResponseMessage;
