import authAxios from './AuthAxios';
import type {
  CampaignsQueryParams,
  GetAllCampaignsResponse,
  GetCampaignTemplateGroupResponse,
  SaveCampaignTemplateAllPayload,
  SaveCampaignTemplateAllResponse,
  SaveCampaignTemplatePayload,
  SaveCampaignTemplateResponse,
  UpdateCampaignTemplateGroupPayload,
  UpdateCampaignTemplateGroupResponse,
} from './types/campaigns-extra.api.types';

export async function getAllCampaigns(payload: CampaignsQueryParams = {}) {
  const query = new URLSearchParams(
    payload as Record<string, string>
  ).toString();
  const url = query ? `campaigns?${query}` : 'campaigns';

  const response = await authAxios.get<GetAllCampaignsResponse>(url);
  return response.data;
}

export async function getAllArchivedCampaigns(
  payload: CampaignsQueryParams = {}
) {
  const queryParams = { ...payload, get_archives: 'true' };
  const query = new URLSearchParams(
    queryParams as Record<string, string>
  ).toString();
  const response = await authAxios.get<GetAllCampaignsResponse>(
    `campaigns?${query}`
  );
  return response.data;
}

export async function getCampaignTemplateGroup() {
  const response =
    await authAxios.get<GetCampaignTemplateGroupResponse>('access-group');
  return response.data;
}

export async function updateCampaignTemplateGroup(
  payload: UpdateCampaignTemplateGroupPayload
) {
  const response = await authAxios.post<UpdateCampaignTemplateGroupResponse>(
    'access-group',
    payload
  );
  return response.data;
}

export async function saveCampaignTemplate(
  payload: SaveCampaignTemplatePayload
) {
  const response = await authAxios.post<SaveCampaignTemplateResponse>(
    '/campaigns/templates',
    payload
  );
  return response.data;
}

export async function saveCampaignTemplateAll(
  payload: SaveCampaignTemplateAllPayload
) {
  const response = await authAxios.post<SaveCampaignTemplateAllResponse>(
    '/campaigns/create-all-template',
    payload
  );
  return response.data;
}
