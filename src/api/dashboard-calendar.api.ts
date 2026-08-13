import authAxios from './AuthAxios';
import type {
  GetCalendarItemsResponse,
  GetTodaysTasksResponse,
  GetCalendarItems2Response,
} from './types/dashboard-calendar.api.types';

function normalizeStatusesParam(statuses: string | string[]) {
  return Array.isArray(statuses) ? statuses.join(',') : statuses;
}

export async function getCalendarItems(
  start: string,
  end: string,
  filter?: string,
  offset = 0,
  assignee = '',
  statuses: string | string[] = '',
  campaign = '',
  sort = 'desc'
) {
  const response = await authAxios.get<GetCalendarItemsResponse>('calendars', {
    params: {
      start_date: start,
      end_date: end,
      filter,
      offset,
      assignee,
      statuses: normalizeStatusesParam(statuses),
      campaign,
      sort,
    },
  });
  return response.data;
}

export async function getTodaysTasks(assignee = '') {
  const response = await authAxios.get<GetTodaysTasksResponse>(`tasks/today`, {
    params: {
      user_id: assignee ? assignee : undefined,
    },
  });
  return response.data;
}

export async function getCalendarItems2(
  start: string,
  end: string,
  offset = 0,
  assignee = '',
  statuses = '',
  campaign = '',
  assigneeType = '',
  search = ''
) {
  const response = await authAxios.get<GetCalendarItems2Response>('tasks', {
    params: {
      assignee_id: assignee,
      assignee_type: assigneeType,
      status: statuses,
      min_due_date: start,
      max_due_date: end,
      campaign_id: campaign,
      limit: 10,
      offset,
      search,
    },
  });
  return response.data;
}
