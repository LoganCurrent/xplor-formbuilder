/** Types for dashboard calendar API */

export interface CalendarItemBase {
  id: number;
  uuid: string;
  name: string;
  scheduled_at: string;
  scheduled_at_day?: string;
  overdue?: boolean;
  associated_contact_first_name?: string;
  associated_contact_last_name?: string;
  associated_contact_email?: string;
  assigned_user_id?: number | null;
  assigned_user_first_name?: string;
  assigned_user_last_name?: string;
  assigned_user_email?: string;
  assigned_type?: string;
  [key: string]: unknown;
}

export interface ScheduledEmailItem extends CalendarItemBase {
  type: 'scheduled_email';
  scheduled?: boolean;
  sent?: boolean;
  email_id?: number | null;
  email_uuid?: string;
  incomplete?: boolean;
}

export interface ScheduledTaskItem extends CalendarItemBase {
  type: 'scheduled_task';
  complete?: boolean;
  phone_call?: number;
}

export type CalendarItem = ScheduledEmailItem | ScheduledTaskItem;

export interface CalendarDayGroup {
  date: string;
  items: CalendarItem[];
}

export interface GetCalendarItemsResponse {
  calendar: CalendarDayGroup[];
}

export interface Task {
  task_id: number;
  task_internal_id: number;
  task_name: string;
  phone_call: number;
  task_complete: number;
  contact_id: number;
  first_name?: string;
  last_name?: string;
  [key: string]: unknown;
}

export interface TodaysTasksMeta {
  completed: number;
  total: number;
}

export interface GetTodaysTasksResponse {
  tasks: Task[];
  meta: TodaysTasksMeta;
}

export interface TasksPagination {
  offset: number;
  limit: number;
  total?: number;
  current_page?: number;
  last_page?: number;
  [key: string]: unknown;
}

export interface GetCalendarItems2Response {
  tasks: Task[];
  pagination: TasksPagination;
}
