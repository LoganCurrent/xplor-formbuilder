import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  CreateScheduledTaskPayload,
  CreateScheduledTaskResponse,
  EditScheduledTaskPayload,
  ReportingScheduledTaskPayload,
  ReportingScheduledTaskResponse,
  ScheduledTaskResponse,
} from './types/scheduled-tasks.api.types';

export async function createScheduledTask(payload: CreateScheduledTaskPayload) {
  const response = await authAxios.post<CreateScheduledTaskResponse>(
    'scheduled-tasks',
    payload
  );
  return response.data;
}

export async function editScheduledTask(
  scheduledTaskId: number | string,
  payload: EditScheduledTaskPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `scheduled-tasks/${scheduledTaskId}`,
    payload
  );
  return response.data;
}

export async function getScheduledTask(scheduledTaskId: number | string) {
  const response = await authAxios.get<ScheduledTaskResponse>(
    `scheduled-tasks/${scheduledTaskId}`
  );
  return response.data;
}

export async function deleteScheduledTask(scheduledTaskId: number | string) {
  const response = await authAxios.delete<ResponseMessage>(
    `scheduled-tasks/${scheduledTaskId}`
  );
  return response.data;
}

export async function reportingScheduledTask(
  payload: ReportingScheduledTaskPayload
) {
  const response = await authAxios.post<ReportingScheduledTaskResponse>(
    'scheduled-tasks/reporting',
    payload
  );
  return response.data;
}
