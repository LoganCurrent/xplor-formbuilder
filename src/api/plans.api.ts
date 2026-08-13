import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  CreateScheduledPlanPayload,
  CreateScheduledPlanResponse,
  GetScheduledPlanResponse,
  GetScheduledPlansResponse,
  GetScheduledPlanTemplateGroupsResponse,
  GetScheduledPlanTemplateResponse,
  GetScheduledPlanTemplatesResponse,
  UpdateScheduledPlanPayload,
} from './types/plans.api.types';

export async function getScheduledPlans() {
  const response = await authAxios.get<GetScheduledPlansResponse>('plans');
  return response.data;
}

export async function createScheduledPlan(payload: CreateScheduledPlanPayload) {
  const response = await authAxios.post<CreateScheduledPlanResponse>(
    'plans',
    payload
  );
  return response.data;
}

export async function updateScheduledPlan(
  planId: number,
  payload: UpdateScheduledPlanPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `plans/${planId}`,
    payload
  );
  return response.data;
}

export async function getScheduledPlan(scheduledPlanId: string) {
  const response = await authAxios.get<GetScheduledPlanResponse>(
    `plans/${scheduledPlanId}`
  );
  return response.data;
}

export async function deleteScheduledPlan(scheduledPlanId: number) {
  const response = await authAxios.delete<ResponseMessage>(
    `plans/${scheduledPlanId}`
  );
  return response.data;
}

export async function getScheduledPlanTemplateGroups() {
  const response = await authAxios.get<GetScheduledPlanTemplateGroupsResponse>(
    'plans/templates/groups'
  );
  return response.data;
}

export async function getScheduledPlanTemplates() {
  const response =
    await authAxios.get<GetScheduledPlanTemplatesResponse>('plans/templates');
  return response.data;
}

export async function getScheduledPlanTemplate(
  scheduledPlanTemplateId: number
) {
  const response = await authAxios.get<GetScheduledPlanTemplateResponse>(
    `plans/templates/${scheduledPlanTemplateId}`
  );
  return response.data;
}
