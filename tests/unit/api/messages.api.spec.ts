import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  getThreads,
  getUnreadThreads,
  markThreadAsUnread,
} from '@/api/messages.api';

jest.mock('@/api/AuthAxios');

/**
 * Direct API tests for messages API functions not covered by component tests.
 * These functions are used by Conversations.vue which has extensive existing tests
 * that mock @/api directly. Fully migrating those tests to authAxios pattern is
 * outside the scope of this coverage task.
 */
describe('messages.api › uncovered functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getThreads', () => {
    it('returns threads and metadata', async () => {
      const mockResponse = {
        threads: {
          '+14076012543': {
            contact_id: 123,
            body: 'test',
            created_at: '2025-01-21 10:00:00',
            unread: false,
          },
        },
        unread: ['+14076002543'],
        metadata: {
          total_count: 100,
          unread_count: 5,
          page_count: 10,
        },
      };

      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(getThreads()).resolves.toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('messages', {
        params: {
          search: undefined,
          limit: undefined,
          offset: undefined,
        },
      });
    });

    it('passes search, limit, and offset parameters', async () => {
      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: { threads: {}, metadata: { total_count: 0 } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await getThreads('john', 100, 2);

      expect(authAxios.get).toHaveBeenCalledWith('messages', {
        params: {
          search: 'john',
          limit: 100,
          offset: 2,
        },
      });
    });
  });

  describe('getUnreadThreads', () => {
    it('returns unread threads and metadata', async () => {
      const mockResponse = {
        threads: {
          '+14076002543': {
            contact_id: 456,
            body: 'unread message',
            created_at: '2025-01-21 11:00:00',
            unread: true,
          },
        },
        unread: ['+14076002543'],
        metadata: {
          total_count: 1,
          unread_count: 1,
          page_count: 1,
        },
      };

      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      const params = {
        limit: 100,
        offset: 1,
        is_read: false,
        search: '',
      };

      await expect(getUnreadThreads(params)).resolves.toEqual(mockResponse);
      expect(authAxios.get).toHaveBeenCalledWith('messages', {
        params: {
          limit: 100,
          offset: 1,
          is_read: false,
          search: undefined,
        },
      });
    });

    it('uses default is_read value of false', async () => {
      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: { threads: {}, metadata: {} },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await getUnreadThreads({ limit: 50 });

      expect(authAxios.get).toHaveBeenCalledWith('messages', {
        params: {
          limit: 50,
          offset: undefined,
          is_read: false,
          search: undefined,
        },
      });
    });

    it('passes all parameters including search', async () => {
      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: { threads: {}, metadata: {} },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await getUnreadThreads({
        limit: 25,
        offset: 2,
        is_read: false,
        search: 'test query',
      });

      expect(authAxios.get).toHaveBeenCalledWith('messages', {
        params: {
          limit: 25,
          offset: 2,
          is_read: false,
          search: 'test query',
        },
      });
    });
  });

  describe('markThreadAsUnread', () => {
    it('posts to mark thread as unread and returns response', async () => {
      const mockResponse = { message: 'Thread marked as unread' };

      jest.mocked(authAxios.post).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await expect(markThreadAsUnread(123)).resolves.toEqual(mockResponse);
      expect(authAxios.post).toHaveBeenCalledWith('messages/123/unread');
    });

    it('accepts string thread IDs', async () => {
      jest.mocked(authAxios.post).mockResolvedValueOnce({
        data: { message: 'Success' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await markThreadAsUnread('thread-uuid-456');

      expect(authAxios.post).toHaveBeenCalledWith(
        'messages/thread-uuid-456/unread'
      );
    });
  });
});
