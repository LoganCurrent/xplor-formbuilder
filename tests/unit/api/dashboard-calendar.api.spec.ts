import { afterEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  getCalendarItems,
  getTodaysTasks,
  getCalendarItems2,
} from '@/api/dashboard-calendar.api';
import type {
  GetCalendarItemsResponse,
  GetTodaysTasksResponse,
  GetCalendarItems2Response,
} from '@/api/types/dashboard-calendar.api.types';

describe('@api/dashboard-calendar.api', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCalendarItems', () => {
    it('serializes array statuses as a comma-separated string for calendars API', async () => {
      const mockResponse: GetCalendarItemsResponse = {
        calendar: [
          {
            date: '2026-07-10',
            items: [
              {
                id: 1,
                uuid: 'test-uuid-1',
                type: 'scheduled_email',
                name: 'Test Email',
                scheduled_at: '2026-07-10 10:00:00',
                scheduled: true,
                sent: false,
              },
            ],
          },
        ],
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      const result = await getCalendarItems(
        '',
        '',
        'emails',
        0,
        '',
        ['draft', 'scheduled']
      );

      expect(result).toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('calendars', {
        params: {
          start_date: '',
          end_date: '',
          filter: 'emails',
          offset: 0,
          assignee: '',
          statuses: 'draft,scheduled',
          campaign: '',
          sort: 'desc',
        },
      });
    });

    it('passes string statuses through unchanged', async () => {
      const mockResponse: GetCalendarItemsResponse = { calendar: [] };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      const result = await getCalendarItems('', '', 'emails', 0, '', 'draft');

      expect(result).toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith(
        'calendars',
        expect.objectContaining({
          params: expect.objectContaining({
            statuses: 'draft',
          }),
        })
      );
    });

    it('returns calendar data with correct shape', async () => {
      const mockResponse: GetCalendarItemsResponse = {
        calendar: [
          {
            date: '2026-07-10',
            items: [
              {
                id: 1,
                uuid: 'task-uuid-1',
                type: 'scheduled_task',
                name: 'Test Task',
                scheduled_at: '2026-07-10 14:00:00',
                complete: false,
                phone_call: 0,
                overdue: false,
              },
              {
                id: 2,
                uuid: 'email-uuid-1',
                type: 'scheduled_email',
                name: 'Test Email',
                scheduled_at: '2026-07-10 16:00:00',
                scheduled: true,
                sent: false,
              },
            ],
          },
        ],
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(
        getCalendarItems('2026-07-10', '2026-07-10')
      ).resolves.toEqual(mockResponse);
    });
  });

  describe('getTodaysTasks', () => {
    it('fetches todays tasks with assignee', async () => {
      const mockResponse: GetTodaysTasksResponse = {
        tasks: [
          {
            task_id: 123,
            task_internal_id: 456,
            task_name: 'Test Task',
            phone_call: 0,
            task_complete: 0,
            contact_id: 789,
            first_name: 'John',
            last_name: 'Doe',
          },
        ],
        meta: {
          completed: 0,
          total: 1,
        },
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(getTodaysTasks('user-123')).resolves.toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
        params: {
          user_id: 'user-123',
        },
      });
    });

    it('fetches all todays tasks when assignee is empty', async () => {
      const mockResponse: GetTodaysTasksResponse = {
        tasks: [],
        meta: {
          completed: 0,
          total: 0,
        },
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(getTodaysTasks()).resolves.toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
        params: {
          user_id: undefined,
        },
      });
    });
  });

  describe('getCalendarItems2', () => {
    it('fetches calendar items with pagination', async () => {
      const mockResponse: GetCalendarItems2Response = {
        tasks: [
          {
            task_id: 1,
            task_internal_id: 100,
            task_name: 'Task 1',
            phone_call: 0,
            task_complete: 0,
            contact_id: 200,
          },
        ],
        pagination: {
          offset: 0,
          limit: 10,
          total: 1,
        },
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(
        getCalendarItems2('2026-07-01', '2026-07-31', 0, 'user-123')
      ).resolves.toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('tasks', {
        params: {
          assignee_id: 'user-123',
          assignee_type: '',
          status: '',
          min_due_date: '2026-07-01',
          max_due_date: '2026-07-31',
          campaign_id: '',
          limit: 10,
          offset: 0,
          search: '',
        },
      });
    });

    it('includes all filter parameters', async () => {
      const mockResponse: GetCalendarItems2Response = {
        tasks: [],
        pagination: {
          offset: 20,
          limit: 10,
        },
      };

      jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(
        getCalendarItems2(
          '2026-07-01',
          '2026-07-31',
          20,
          'user-456',
          'complete',
          'campaign-789',
          'user',
          'test search'
        )
      ).resolves.toEqual(mockResponse);

      expect(authAxios.get).toHaveBeenCalledWith('tasks', {
        params: {
          assignee_id: 'user-456',
          assignee_type: 'user',
          status: 'complete',
          min_due_date: '2026-07-01',
          max_due_date: '2026-07-31',
          campaign_id: 'campaign-789',
          limit: 10,
          offset: 20,
          search: 'test search',
        },
      });
    });
  });
});

