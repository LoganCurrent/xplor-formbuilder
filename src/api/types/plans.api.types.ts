import type { ResponseMessage } from './accounts.integrations.api.types';

export interface ScheduledPlan {
  id: number;
  uuid: string;
  name: string;
  created_at: string;
  [key: string]: unknown;
}

export interface ScheduledPlanItem {
  id: number;
  uuid: string;
  name: string;
  type: string;
  scheduled?: boolean;
  sent?: boolean;
  scheduled_at?: string;
  email_id?: number;
  email_uuid?: string;
  complete?: boolean;
  phone_call?: number;
  associated_contact_first_name?: string;
  associated_contact_last_name?: string;
  associated_contact_email?: string;
  assigned_user_id?: number;
  assigned_user_first_name?: string;
  assigned_user_last_name?: string;
  assigned_user_email?: string;
  [key: string]: unknown;
}

export interface ScheduledPlanItems {
  [date: string]: ScheduledPlanItem[];
}

export interface GetScheduledPlansResponse {
  scheduled_plans: ScheduledPlan[];
}

export interface CreateScheduledPlanPayload {
  name: string;
  template?: string;
  date?: string | null;
  [key: string]: unknown;
}

export interface CreateScheduledPlanResponse extends ResponseMessage {
  scheduled_plan: ScheduledPlan;
}

export interface UpdateScheduledPlanPayload {
  name?: string;
  [key: string]: unknown;
}

export interface GetScheduledPlanResponse {
  scheduled_plan: ScheduledPlan;
  scheduled_plan_items: ScheduledPlanItems;
}

export interface ScheduledPlanTemplateGroup {
  name: string;
  [key: string]: unknown;
}

export interface GetScheduledPlanTemplateGroupsResponse {
  groups: ScheduledPlanTemplateGroup[];
}

export interface ScheduledPlanTemplate {
  id: number;
  name: string;
  description: string;
  date_string?: string;
  items?: ScheduledPlanTemplateItem[];
  [key: string]: unknown;
}

export interface ScheduledPlanTemplateItem {
  id: number;
  name: string;
  type: string;
  relative_days: number;
  email?: unknown;
  [key: string]: unknown;
}

export interface GetScheduledPlanTemplatesResponse {
  templates: ScheduledPlanTemplate[];
}

export interface GetScheduledPlanTemplateResponse {
  scheduled_plan_template: ScheduledPlanTemplate;
}
