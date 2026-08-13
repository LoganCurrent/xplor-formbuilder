import type {
  ResponseMessage,
  PaginatedMetadata,
} from './accounts.integrations.api.types';
import type { Comment } from './comments.api.types';

export interface ScheduledEmailPayload {
  name: string;
  scheduled_at: string;
  template_email_id?: number;
  campaign_id?: number | null;
  plan_id?: number | null;
  email_id?: number | null;
  assigned_user_id?: number | null;
  assigned_type?: string;
  time?: string;
  corporate_push?: boolean;
  [key: string]: unknown;
}

export interface LinkedChildPayload {
  scheduled_email_id: number;
  subaccount_ids: number[];
  editable: boolean;
}

export interface PushToChildPayload {
  scheduled_email_id: number;
  child_account_id: number;
  [key: string]: unknown;
}

export interface QuickSendPayload {
  scheduled_email_id: number;
  [key: string]: unknown;
}

export interface UpdateAccountScheduledEmailPayload {
  [key: string]: unknown;
}

export interface AssignedUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  email: string;
}

export interface ScheduledPlan {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface AssociatedContact {
  id: number;
  uuid: string;
  email: string;
  first_name: string;
  last_name: string;
  brandbot_phone?: string;
  [key: string]: unknown;
}

export interface Task {
  id: number;
  uuid: string;
  name: string;
  note?: string | null;
  phone_call?: number;
  outcome?: string | null;
  outcome_user_id?: number | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  outcome_author?: AssignedUser | null;
  [key: string]: unknown;
}

export interface ScheduledAt {
  date: string;
  timezone_type: number;
  timezone: string;
}

export interface ScheduledEmail {
  id: number;
  uuid: string;
  account_id: number;
  name: string;
  type?: string;
  status?: string;
  incomplete?: number | boolean;
  sent?: number | boolean;
  scheduled?: number | boolean;
  draft?: boolean;
  overdue?: number | boolean;
  locked?: boolean;
  email_id?: number | null;
  email_uuid?: string | null;
  template_email_id?: number | null;
  campaign_id?: number | null;
  plan_id?: number | null;
  assigned_user_id?: number | null;
  assigned_type?: string | null;
  created_user_id?: number | null;
  last_completed_user_id?: number | null;
  last_completed_at?: string | null;
  scheduled_at: string | ScheduledAt;
  send_time?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  assigned_user?: AssignedUser | null;
  scheduled_plan?: ScheduledPlan | null;
  associated_contact?: AssociatedContact | null;
  task?: Task;
  comments?: Comment[];
  variant?: string;
  [key: string]: unknown;
}

export interface LinkedChild {
  account_id: number;
  account_name?: string;
  account_scheduled_email_id: number;
  scheduled_email_id?: number;
  status?: string;
  [key: string]: unknown;
}

export interface AddScheduledEmailResponse extends ResponseMessage {
  scheduled_email: ScheduledEmail;
}

export interface GetScheduledEmailResponse {
  scheduled_email: ScheduledEmail;
}

export interface GetScheduledEmailsResponse {
  items: ScheduledEmail[];
  pagination: PaginatedMetadata;
}

export interface FetchScheduledEmailsResponse {
  daily_scheduled_emails: ScheduledEmail[];
}

export interface GetCommentsScheduledEmailResponse {
  comments: Comment[];
}

export interface GetScheduledEmailLinkedChildrenResponse {
  children: LinkedChild[];
}
