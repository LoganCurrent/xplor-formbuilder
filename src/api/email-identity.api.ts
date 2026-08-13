import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  GetVerifiedEmailsResponse,
  CreateVerifiedEmailPayload,
  ConfirmVerifiedEmailPayload,
} from './types/email-identity.api.types';

export async function getVerifiedEmails(includeUnverified?: boolean) {
  const response = await authAxios.get<GetVerifiedEmailsResponse>(
    'verified-emails',
    {
      params: {
        include_unconfirmed: includeUnverified,
      },
    }
  );
  return response.data;
}

export async function deleteVerifiedEmails(verifiedEmailId: number) {
  const response = await authAxios.delete<ResponseMessage>(
    `verified-emails/${verifiedEmailId}`
  );
  return response.data;
}

export async function createVerifiedEmails(
  payload: CreateVerifiedEmailPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'verified-emails',
    payload
  );
  return response.data;
}

export async function confirmVerifiedEmail(
  payload: ConfirmVerifiedEmailPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'verified-emails/confirm',
    payload
  );
  return response.data;
}

export async function resendVerifiedEmail(verifiedEmailId: number) {
  const response = await authAxios.post<ResponseMessage>(
    `verified-emails/${verifiedEmailId}/resend`
  );
  return response.data;
}
