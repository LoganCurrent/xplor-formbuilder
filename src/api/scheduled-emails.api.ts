import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  AddScheduledEmailResponse,
  FetchScheduledEmailsResponse,
  GetCommentsScheduledEmailResponse,
  GetScheduledEmailLinkedChildrenResponse,
  GetScheduledEmailResponse,
  GetScheduledEmailsResponse,
  LinkedChildPayload,
  PushToChildPayload,
  QuickSendPayload,
  ScheduledEmailPayload,
  UpdateAccountScheduledEmailPayload,
} from './types/scheduled-emails.api.types';

export async function addScheduledEmail(payload: ScheduledEmailPayload) {
  const response = await authAxios.post<AddScheduledEmailResponse>(
    'scheduled-emails',
    payload
  );
  return response.data;
}

export async function getScheduledEmail(uuid: string) {
  const response = await authAxios.get<GetScheduledEmailResponse>(
    `scheduled-emails/${uuid}`
  );
  return response.data;
}

export async function updateScheduledEmail(
  scheduledEmailId: number | string,
  payload: Partial<ScheduledEmailPayload>
) {
  const response = await authAxios.put<ResponseMessage>(
    `scheduled-emails/${scheduledEmailId}`,
    payload
  );
  return response.data;
}

export async function deleteScheduledEmail(scheduledEmailId: number | string) {
  const response = await authAxios.delete<ResponseMessage>(
    `scheduled-emails/${scheduledEmailId}`
  );
  return response.data;
}

export async function getCommentsScheduledEmail(
  scheduledEmailId: number | string
) {
  const response = await authAxios.get<GetCommentsScheduledEmailResponse>(
    `scheduled-emails/${scheduledEmailId}/comments`
  );
  return response.data;
}

export async function scheduledEmailLinkChildren(payload: LinkedChildPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'scheduled-emails/link-children',
    payload
  );
  return response.data;
}

export async function getScheduledEmailLinkedChildren(
  scheduledEmailId: number | string
) {
  const response = await authAxios.get<GetScheduledEmailLinkedChildrenResponse>(
    `scheduled-emails/${scheduledEmailId}/linked-children`
  );
  return response.data;
}

export async function updateAccountScheduledEmail(
  payload: UpdateAccountScheduledEmailPayload,
  accountScheduledEmailId: number | string
) {
  const response = await authAxios.put<ResponseMessage>(
    `scheduled-emails/update-account-scheduled-email/${accountScheduledEmailId}`,
    payload
  );
  return response.data;
}

export async function deleteAccountScheduledEmail(
  accountScheduledEmailId: number | string
) {
  const response = await authAxios.delete<ResponseMessage>(
    `scheduled-emails/update-account-scheduled-email/${accountScheduledEmailId}`
  );
  return response.data;
}

export async function pushToChild(payload: PushToChildPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'scheduled-emails/push-child',
    payload
  );
  return response.data;
}

export async function quickSendScheduledEmail(payload: QuickSendPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'scheduled-emails/quick-send',
    payload
  );
  return response.data;
}

export async function getScheduledEmails(
  page: number,
  perPage: number,
  query: string,
  filter: string,
  statuses: string,
  sort: string
) {
  const response = await authAxios.get<GetScheduledEmailsResponse>(
    `scheduled-emails`,
    {
      params: {
        page,
        per_page: perPage,
        query,
        filter,
        statuses: statuses ? statuses : undefined,
        sort,
      },
    }
  );
  return response.data;
}

export async function fetchScheduledEmails() {
  const response = await authAxios.get<FetchScheduledEmailsResponse>(
    '/scheduled-emails/daily-range'
  );
  return response.data;
}
