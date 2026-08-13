import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

// Simple wrapper component to test API functions
const TestWrapper = defineComponent({
  template: '<div></div>',
  methods: {
    async testGetScheduledEmail(uuid) {
      return await api.getScheduledEmail(uuid);
    },
    async testDeleteScheduledEmail(id) {
      return await api.deleteScheduledEmail(id);
    },
    async testGetComments(id) {
      return await api.getCommentsScheduledEmail(id);
    },
  },
});

describe('ScheduledEmail API Functions Coverage', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'scheduled-emails/test-uuid-123': {
        scheduled_email: {
          id: 456,
          uuid: 'test-uuid-123',
          name: 'Test Email',
          status: 'scheduled',
        },
      },
      'scheduled-emails/456/comments': {
        comments: [
          { id: 1, text: 'Test comment 1' },
          { id: 2, text: 'Test comment 2' },
        ],
      },
    });
    setupIntegrationsAuthAxiosDelete({
      'scheduled-emails/456': { message: 'Scheduled email deleted' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('calls getScheduledEmail via authAxios', async () => {
    const wrapper = mount(TestWrapper, mocksOpts);

    const result = await wrapper.vm.testGetScheduledEmail('test-uuid-123');
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'scheduled-emails/test-uuid-123'
    );
    expect(result).toEqual({
      scheduled_email: {
        id: 456,
        uuid: 'test-uuid-123',
        name: 'Test Email',
        status: 'scheduled',
      },
    });
  });

  it('calls deleteScheduledEmail via authAxios', async () => {
    const wrapper = mount(TestWrapper, mocksOpts);

    const result = await wrapper.vm.testDeleteScheduledEmail(456);
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('scheduled-emails/456');
    expect(result).toEqual({ message: 'Scheduled email deleted' });
  });

  it('calls getCommentsScheduledEmail via authAxios', async () => {
    const wrapper = mount(TestWrapper, mocksOpts);

    const result = await wrapper.vm.testGetComments(456);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('scheduled-emails/456/comments');
    expect(result).toEqual({
      comments: [
        { id: 1, text: 'Test comment 1' },
        { id: 2, text: 'Test comment 2' },
      ],
    });
  });
});
