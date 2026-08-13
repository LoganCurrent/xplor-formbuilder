import authAxios from './AuthAxios';
import type {
  GetEmailResponse,
  PutEmailPayload,
  PutEmailResponse,
  GetEmailPreviewResponse,
  SendTestEmailPayload,
  SendTestEmailResponse,
  GetEmailEditorSectionsResponse,
  GetBlocksForSectionResponse,
  SaveFooterPayload,
  SaveFooterResponse,
  EmailPerformanceResponse,
  EmailPerformanceContactsResponse,
} from './types/emails.api.types';

export async function getEmail(emailId: number | string) {
  const response = await authAxios.get<GetEmailResponse>(`emails/${emailId}`);
  return response.data;
}

export async function putEmail(
  emailId: number | string,
  payload: PutEmailPayload
) {
  const response = await authAxios.put<PutEmailResponse>(
    `emails/${emailId}`,
    payload
  );
  return response.data;
}

export async function getEmailPreview(emailId: number | string) {
  const response = await authAxios.get<GetEmailPreviewResponse>(
    `emails/${emailId}/preview`
  );
  return response.data;
}

export async function sendTestEmail(
  emailId: number | string,
  payload: SendTestEmailPayload
) {
  const response = await authAxios.post<SendTestEmailResponse>(
    `emails/${emailId}/test`,
    payload
  );
  return response.data;
}

export async function getEmailEditorSections() {
  const response = await authAxios.get<GetEmailEditorSectionsResponse>(
    'emails/editor/sections'
  );
  return response.data;
}

export async function getBlocksForSection(uuid: string) {
  const response = await authAxios.get<GetBlocksForSectionResponse>(
    `emails/editor/sections/${uuid}/blocks`
  );
  return response.data;
}

export async function saveFooter(payload: SaveFooterPayload) {
  const response = await authAxios.post<SaveFooterResponse>(
    'emails/footer',
    payload
  );
  return response.data;
}

export async function emailPerformance(uuid: string) {
  const response = await authAxios.get<EmailPerformanceResponse>(
    `emails/${uuid}/performance`
  );
  return response.data;
}

export async function emailPerformanceContacts(
  uuid: string,
  event: string,
  page: number = 1,
  query: string = ''
) {
  const response = await authAxios.get<EmailPerformanceContactsResponse>(
    `emails/${uuid}/performance-contacts/${event}`,
    {
      params: {
        page,
        query,
      },
    }
  );
  return response.data;
}
