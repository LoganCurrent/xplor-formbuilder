import type { ResponseMessage } from './accounts.integrations.api.types';

export interface Template {
  id: number;
  uuid: string;
  name: string;
  subject?: string;
  pre_header_text?: string;
  type: string;
  mode?: string;
  body?: string;
  [key: string]: unknown;
}

export interface Purpose {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface Suite {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface GetTemplatePreviewPayload {
  type: string;
  uuid: string;
  payload: string;
}

export interface GetTemplatePreviewResponse {
  html: string;
}

export interface NewEmailTemplatePayload {
  action: string;
  name?: string;
  type?: string;
  mode?: string;
  email_purpose_id?: number;
  email_suite_id?: number;
  subject?: string;
  pre_header?: string;
  mjml?: string;
  [key: string]: unknown;
}

export interface NewEmailTemplatePurposeSuiteResponse {
  model: Purpose | Suite;
}

export interface NewEmailTemplateResponse extends ResponseMessage {}

export interface TemplatePurposesResponse {
  purposes: Purpose[];
}

export interface TemplateSuitesResponse {
  suites: Suite[];
}

export interface GetEmailTemplatesResponse {
  templates: Template[];
}

export interface GetEmailTemplatesSavedResponse {
  templates: Template[];
  franchise?: Template[];
}

export interface UpdateEmailTemplatesSavedPayload {
  brandbot?: boolean;
  template?: Partial<Template>;
  mjml?: string;
  [key: string]: unknown;
}

export interface UpdateEmailTemplatesSavedResponse extends ResponseMessage {}

export interface DeleteEmailTemplatesSavedResponse extends ResponseMessage {}

export interface GetAllEmailTemplatesResponse {
  templates: Template[];
}
