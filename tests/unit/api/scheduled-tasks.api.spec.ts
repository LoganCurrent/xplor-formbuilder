import authAxios from '@/api/AuthAxios';
import { createScheduledTask } from '@/api/scheduled-tasks.api';

jest.mock('@/api/AuthAxios');

describe('scheduled-tasks.api', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createScheduledTask', () => {
    it('posts to scheduled-tasks endpoint and returns response data', async () => {
      const mockPayload = {
        name: 'Test Task',
        note: 'Test note',
        scheduled_at: '2025-03-01',
        assigned_user_id: 1,
        associated_contact_id: 456,
      };

      const mockResponse = {
        message: 'Task created successfully',
        scheduled_task: {
          id: 999,
          task: { name: 'Test Task' },
        },
      };

      jest.mocked(authAxios.post).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      });

      const result = await createScheduledTask(mockPayload);

      expect(authAxios.post).toHaveBeenCalledWith('scheduled-tasks', mockPayload);
      expect(result).toEqual(mockResponse);
    });
  });
});
