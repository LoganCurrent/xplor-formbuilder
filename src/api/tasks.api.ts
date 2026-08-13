import authAxios from './AuthAxios';
import type { GetCampaignsListResponse } from './types/tasks.api.types';

export async function getCampaignsList() {
  const response =
    await authAxios.get<GetCampaignsListResponse>('/tasks/campaigns');
  return response.data;
}
