import type { ResponseMessage } from './accounts.integrations.api.types';

export interface CreateFunnelPayload {
  name: string;
  [key: string]: unknown;
}

export interface Funnel {
  id: number;
  uuid: string;
  name: string;
  updated_at: string;
  [key: string]: unknown;
}

export interface CreateFunnelResponse extends ResponseMessage {
  funnel: Funnel;
}

export interface GetFunnelsResponse {
  funnels: Funnel[];
}

export interface FunnelStage {
  id: number;
  name: string;
  count: number;
  __id?: number;
  [key: string]: unknown;
}

export interface GetFunnelResponse {
  funnel: Funnel;
  stages: FunnelStage[];
}

export interface UpdateFunnelPayload {
  name?: string;
  stage?: string;
  [key: string]: unknown;
}

export interface FunnelWithStage {
  id: number;
  stage: string;
  [key: string]: unknown;
}

export interface FunnelsWithStagesResponse {
  funnels: FunnelWithStage[];
}

export interface AddContactToFunnelPayload {
  contact_id: number;
  stage_id: number;
}

export interface RemoveContactFromFunnelPayload {
  contact_id: number;
  stage_id: number;
}

export interface Contact {
  id: number;
  uuid: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
  [key: string]: unknown;
}

export interface GetContactsInStageResponse {
  contacts: Contact[];
}
