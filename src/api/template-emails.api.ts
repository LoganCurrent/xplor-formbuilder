import authAxios from './AuthAxios';
import type { DeleteTemplateResponse } from './types/template-emails.api.types';

export async function deleteTemplate(templateId: number) {
  const response = await authAxios.delete<DeleteTemplateResponse>(
    `template-emails/${templateId}`
  );
  return response.data;
}
