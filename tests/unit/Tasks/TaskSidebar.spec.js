import { shallowMount } from '@vue/test-utils';
import TasksSidebar from '@/components/Tasks/TasksSidebar.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('TasksSidebar.vue', () => {
  let wrapper;

  beforeEach(() => {
    window.confirm = jest.fn(() => true);

    setupIntegrationsAuthAxiosGet({
      'scheduled-tasks/123': {
        scheduled_task: {
          task: { name: 'Sample Task', note: null },
          scheduled_at: '2024-09-04 00:00:00',
          assigned_user: {
            id: 12849,
            first_name: 'Fake',
            last_name: 'User',
            email: 'fake.user@xplortechnologies.com',
          },
          associated_contact: null,
        },
      },
    });

    setupIntegrationsAuthAxiosPut({
      'scheduled-tasks/123': { message: 'Task updated successfully' },
    });

    wrapper = shallowMount(TasksSidebar, {
      ...createDefaultMocks(),
      propsData: {
        scheduledTaskId: null,
        scheduledPlanId: null,
        associatedContact: null,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('should remove assigned user without sending request when scheduledTaskId is null', async () => {
    wrapper.setData({
      scheduled_task: {
        assigned_user: {
          id: 1,
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
        },
      },
    });

    await wrapper.vm.removeAssigned();

    expect(wrapper.vm.scheduled_task.assigned_user).toBeNull();
    expect(authAxios.put).not.toHaveBeenCalled();
  });

  it('should send request to backend for assigned user when scheduledTaskId is present', async () => {
    wrapper.setData({
      scheduled_task: {
        assigned_user: {
          id: 1,
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
        },
      },
    });

    await wrapper.setProps({ scheduledTaskId: 123 });

    await wrapper.vm.removeAssigned();

    expect(authAxios.put).toHaveBeenCalledWith('scheduled-tasks/123', {
      assigned_user_id: null,
    });
  });

  it('should remove associated contact without sending request when scheduledTaskId is null', async () => {
    wrapper.setData({
      scheduled_task: {
        associated_contact: {
          id: 1,
          name: 'John Doe',
        },
      },
    });

    await wrapper.vm.removeAssociated();

    expect(wrapper.vm.scheduled_task.associated_contact).toBeNull();
    expect(authAxios.put).not.toHaveBeenCalled();
  });

  it('should send request to backend for associated contact when scheduledTaskId is present', async () => {
    wrapper.setData({
      scheduled_task: {
        associated_contact: {
          id: 1,
          name: 'John Doe',
        },
      },
    });

    await wrapper.setProps({ scheduledTaskId: 123 });

    await wrapper.vm.removeAssociated();

    expect(authAxios.put).toHaveBeenCalledWith('scheduled-tasks/123', {
      associated_contact_id: null,
    });
  });
});
