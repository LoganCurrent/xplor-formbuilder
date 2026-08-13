import type { ResponseMessage } from './accounts.integrations.api.types';

export interface Author {
  first_name?: string | null;
  last_name?: string | null;
  email: string;
}

export interface Comment {
  id: number;
  uuid: string;
  user_id: number;
  body: string;
  created_at: string;
  author: Author;
}

export interface Task {
  id: number;
  uuid: string;
  name: string | null;
  note: string | null;
  phone_call: number;
  outcome: string | null;
  outcome_user_id: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  outcome_author: Author | null;
}

export interface AssociatedContact {
  id: number;
  uuid: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  brandbot_phone?: string | null;
  [key: string]: unknown;
}

export interface AssignedUser {
  id?: number;
  uuid?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  type?: 'user' | 'group';
  name?: string;
  [key: string]: unknown;
}

export interface ScheduledTask {
  id: number;
  uuid: string;
  account_id: number;
  task_id: number;
  campaign_id: number | null;
  plan_id: number | null;
  complete: boolean;
  associated_contact_id: number | null;
  assigned_user_id: number | null;
  assigned_type: string;
  created_user_id: number;
  last_completed_user_id: number | null;
  last_completed_at: string | null;
  scheduled_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  task: Task;
  associated_contact: AssociatedContact | null;
  comments: Comment[];
  scheduled_plan: unknown | null;
  assigned_user: AssignedUser | null;
}

export interface CreateScheduledTaskPayload {
  name: string;
  note?: string | null;
  scheduled_at: string;
  assigned_user_id?: number | string | { uuid: string; type?: string } | null;
  associated_contact_id?: number | null;
  plan_id?: number | null;
  phone_call?: number;
  complete?: boolean;
  type?: string;
  [key: string]: unknown;
}

export interface EditScheduledTaskPayload {
  name?: string;
  note?: string | null;
  scheduled_at?: string;
  assigned_user_id?: number | string | { uuid: string; type?: string } | null;
  associated_contact_id?: number | null;
  complete?: boolean;
  type?: string;
  [key: string]: unknown;
}

export interface ScheduledTaskResponse {
  scheduled_task: ScheduledTask;
}

export interface CreateScheduledTaskResponse extends ResponseMessage {
  scheduled_task?: ScheduledTask;
}

export interface ReportingScheduledTaskPayload {
  start: string;
  end: string;
  [key: string]: unknown;
}

export interface ReportingScheduledTaskResponse {
  stats: unknown;
}
