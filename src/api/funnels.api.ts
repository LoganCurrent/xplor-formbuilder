import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  CreateFunnelPayload,
  CreateFunnelResponse,
  GetFunnelsResponse,
  GetFunnelResponse,
  UpdateFunnelPayload,
  FunnelsWithStagesResponse,
  AddContactToFunnelPayload,
  RemoveContactFromFunnelPayload,
  GetContactsInStageResponse,
} from './types/funnels.api.types';

export async function createFunnel(payload: CreateFunnelPayload) {
  const response = await authAxios.post<CreateFunnelResponse>(
    'funnels',
    payload
  );
  return response.data;
}

export async function getFunnels() {
  const response = await authAxios.get<GetFunnelsResponse>('funnels');
  return response.data;
}

export async function getFunnel(funnelId: string) {
  const response = await authAxios.get<GetFunnelResponse>(
    `funnels/${funnelId}`
  );
  return response.data;
}

export async function updateFunnel(
  payload: UpdateFunnelPayload,
  funnelId: number
) {
  const response = await authAxios.put<ResponseMessage>(
    `funnels/${funnelId}`,
    payload
  );
  return response.data;
}

export async function deleteFunnel(funnelId: number) {
  const response = await authAxios.delete<ResponseMessage>(
    `funnels/${funnelId}`
  );
  return response.data;
}

export async function funnelsWithStages() {
  const response =
    await authAxios.get<FunnelsWithStagesResponse>('funnels/stages');
  return response.data;
}

export async function addContactToFunnel(payload: AddContactToFunnelPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'funnels/contact',
    payload
  );
  return response.data;
}

export async function removeContactFromFunnel(
  payload: RemoveContactFromFunnelPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'funnels/contact/remove',
    payload
  );
  return response.data;
}

export async function getContactsInStage(stageId: number) {
  const response = await authAxios.get<GetContactsInStageResponse>(
    `funnels/stages/${stageId}/contacts`
  );
  return response.data;
}
