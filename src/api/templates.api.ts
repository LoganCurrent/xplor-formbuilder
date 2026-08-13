import authAxios from './AuthAxios';
import type {
  DeleteEmailTemplatesSavedResponse,
  GetAllEmailTemplatesResponse,
  GetEmailTemplatesResponse,
  GetEmailTemplatesSavedResponse,
  GetTemplatePreviewPayload,
  GetTemplatePreviewResponse,
  NewEmailTemplatePayload,
  NewEmailTemplatePurposeSuiteResponse,
  NewEmailTemplateResponse,
  TemplatePurposesResponse,
  TemplateSuitesResponse,
  UpdateEmailTemplatesSavedPayload,
  UpdateEmailTemplatesSavedResponse,
} from './types/templates.api.types';

export async function getTemplatePreview(payload: GetTemplatePreviewPayload) {
  const response = await authAxios.post<GetTemplatePreviewResponse>(
    'templates/preview',
    payload
  );
  return response.data;
}

export async function newEmailTemplate(
  payload: NewEmailTemplatePayload
): Promise<NewEmailTemplatePurposeSuiteResponse | NewEmailTemplateResponse> {
  const response = await authAxios.post<
    NewEmailTemplatePurposeSuiteResponse | NewEmailTemplateResponse
  >('templates', payload);
  return response.data;
}

export async function templatePurposes() {
  const response =
    await authAxios.get<TemplatePurposesResponse>('templates/purposes');
  return response.data;
}

export async function templateSuites() {
  const response =
    await authAxios.get<TemplateSuitesResponse>('templates/suites');
  return response.data;
}

export async function getEmailTemplates(type: string, mode: string) {
  const response = await authAxios.get<GetEmailTemplatesResponse>('templates', {
    params: {
      type,
      mode,
    },
  });
  return response.data;
}

export async function getEmailTemplatesSaved(type: string) {
  const response = await authAxios.get<GetEmailTemplatesSavedResponse>(
    'templates/saved',
    {
      params: {
        type,
      },
    }
  );
  return response.data;
}

export async function updateEmailTemplatesSaved(
  templateId: number | string,
  payload: UpdateEmailTemplatesSavedPayload
) {
  const response = await authAxios.put<UpdateEmailTemplatesSavedResponse>(
    `templates/${templateId}`,
    payload
  );
  return response.data;
}

export async function deleteEmailTemplatesSaved(
  templateId: number | string,
  brandbot: boolean | null = null
) {
  const response = await authAxios.delete<DeleteEmailTemplatesSavedResponse>(
    `templates/${templateId}`,
    {
      params: {
        brandbot,
      },
    }
  );
  return response.data;
}

export async function getAllEmailTemplates() {
  const response =
    await authAxios.get<GetAllEmailTemplatesResponse>('templates/all');
  return response.data;
}
