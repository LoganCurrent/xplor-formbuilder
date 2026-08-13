export interface Campaign {
  id: number;
  is_archived: number;
  [key: string]: unknown;
}

export interface GetCampaignsListResponse {
  campaigns: Campaign[];
}
