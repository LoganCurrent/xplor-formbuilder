import { mount } from '@vue/test-utils';
import TasksSidebar from '@/components/Tasks/TasksSidebar.vue';
import authAxios from '@/api/AuthAxios';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor, within } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const USER_ID = 42;
const SCHEDULED_TASK_ROUTE = 'scheduled-tasks/1';
const COMMENT_ROUTE = 'comments/comment-uuid-1';

const createComment = (overrides = {}) => ({
  id: 1,
  uuid: 'comment-uuid-1',
  user_id: USER_ID,
  body: 'Existing comment',
  created_at: '2025-01-21 12:45:20',
  author: {
    first_name: 'Test',
    last_name: 'User',
    email: 'test@example.com',
  },
  ...overrides,
});

const scheduled_task_mock = {
  scheduled_task: {
    id: 1,
    uuid: 'cbc55756-b0e5-410d-b9a1-512037f5689f',
    account_id: 4088,
    task_id: 1,
    campaign_id: null,
    plan_id: null,
    complete: false,
    associated_contact_id: 123,
    assigned_user_id: null,
    assigned_type: 'user',
    created_user_id: 1,
    last_completed_user_id: null,
    last_completed_at: null,
    scheduled_at: '2025-01-21 00:00:00',
    created_at: '2025-01-21 12:45:20',
    updated_at: '2025-01-21 12:45:36',
    deleted_at: null,
    task: {
      id: 1,
      uuid: '4773e6c3-691d-429e-aaf3-00f8d56f318e',
      name: 'TASK',
      note: null,
      phone_call: 0,
      outcome: null,
      outcome_user_id: null,
      created_at: '2025-01-21 12:45:20',
      updated_at: '2025-01-21 12:45:20',
      deleted_at: null,
      outcome_author: null,
    },
    associated_contact: {
      id: 123,
      uuid: 'test-uuid',
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      brandbot_phone: '555-1234',
    },
    comments: [],
    scheduled_plan: null,
    assigned_user: null,
  },
};

const scheduledTaskWithComments = (comments = []) => ({
  scheduled_task: {
    ...scheduled_task_mock.scheduled_task,
    comments,
  },
});

const setupScheduledTaskPut = () => {
  setupIntegrationsAuthAxiosPut({
    [SCHEDULED_TASK_ROUTE]: { message: 'Scheduled Task updated!' },
  });
};

const groupAssignee = {
  type: 'group',
  uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
  name: 'Studio Manager + Studio Account',
  email: 'Studio Manager + Studio Account',
};

const createWrapper = (propsData = {}, storeOverrides = {}) => {
  return mount(TasksSidebar, {
    propsData,
    ...createDefaultMocks(storeOverrides),
    data() {
      return {
        comment: null,
        edit_note: false,
        edit_name: false,
        edit_date: false,
        assign_modal: false,
        associate_modal: false,
        scheduled_task: {
          task: {
            name: null,
            note: null,
          },
          scheduled_at: null,
          assigned_user: {
            first_name: 'John',
            last_name: 'Doe',
            email: 'john.doe@gmail.coms',
          },
          associated_contact: {
            first_name: 'test',
            last_name: 'test',
          },
          comments: [],
        },
      };
    },
  });
};

describe('Remove associated contact from task', () => {
  let wrapper;

  beforeEach(() => {
    global.confirm = jest.fn();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('Remove the associated contact when the task has not been created', async () => {
    wrapper = createWrapper();
    const deleteIcon = wrapper.find('[data-remove-associated]');
    expect(deleteIcon.exists()).toBeTruthy();

    global.confirm.mockReturnValueOnce(true);

    await deleteIcon.trigger('click');

    expect(wrapper.vm.scheduled_task.associated_contact).toEqual(null);
  });

  it('Remove the associated contact when the task has been created', async () => {
    let fetchCount = 0;

    setupIntegrationsAuthAxiosGet({
      [SCHEDULED_TASK_ROUTE]: () => {
        fetchCount += 1;

        if (fetchCount >= 2) {
          return {
            scheduled_task: {
              ...scheduled_task_mock.scheduled_task,
              associated_contact: null,
              associated_contact_id: null,
            },
          };
        }

        return scheduled_task_mock;
      },
    });
    setupScheduledTaskPut();

    wrapper = createWrapper({ scheduledTaskId: 1 });
    await flushPromises();

    const deleteIcon = wrapper.find('[data-remove-associated]');
    expect(deleteIcon.exists()).toBeTruthy();

    global.confirm.mockReturnValue(true);

    await deleteIcon.trigger('click');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(SCHEDULED_TASK_ROUTE, {
      associated_contact_id: null,
    });

    await wrapper.vm.fetchTask();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(SCHEDULED_TASK_ROUTE);
    expect(wrapper.vm.scheduled_task.associated_contact).toEqual(null);
  });
});

describe('saveTask with group assignee and taskGroupAssigneeTypeFix feature flag', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      [SCHEDULED_TASK_ROUTE]: scheduled_task_mock,
    });
    setupScheduledTaskPut();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('sets assigned_user_id.type to "group" when flag is true and assignee type is group', async () => {
    wrapper = createWrapper(
      { scheduledTaskId: 1 },
      { featureFlags: { taskGroupAssigneeTypeFix: true } }
    );
    await flushPromises();
    wrapper.vm.scheduled_task.task.name = 'Gift tote bag';
    wrapper.vm.scheduled_task.scheduled_at = '2026-03-31';
    wrapper.vm.scheduled_task.assigned_user = { ...groupAssignee };
    wrapper.vm.scheduled_task.associated_contact = { id: 1185713562 };

    wrapper.vm.saveTask();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      SCHEDULED_TASK_ROUTE,
      expect.objectContaining({
        assigned_user_id: expect.objectContaining({
          type: 'group',
          uuid: groupAssignee.uuid,
        }),
      })
    );
  });

  it('does not set assigned_user_id.type when flag is false and assignee has uuid', async () => {
    wrapper = createWrapper({ scheduledTaskId: 1 });
    await flushPromises();
    wrapper.vm.scheduled_task.task.name = 'Gift tote bag';
    wrapper.vm.scheduled_task.scheduled_at = '2026-03-31';
    wrapper.vm.scheduled_task.assigned_user = {
      uuid: groupAssignee.uuid,
      name: groupAssignee.name,
      email: groupAssignee.email,
    };
    wrapper.vm.scheduled_task.associated_contact = { id: 1185713562 };

    wrapper.vm.saveTask();
    await flushPromises();

    const calls = jest.mocked(authAxios.put).mock.calls;
    const lastCall = calls[calls.length - 1];
    expect(lastCall[0]).toBe(SCHEDULED_TASK_ROUTE);
    expect(lastCall[1].assigned_user_id).toBeDefined();
    expect(lastCall[1].assigned_user_id.type).toBeUndefined();
  });

  it('does not set assigned_user_id.type to "group" when assignee is a user with uuid and flag is true', async () => {
    wrapper = createWrapper(
      { scheduledTaskId: 1 },
      { featureFlags: { taskGroupAssigneeTypeFix: true } }
    );
    await flushPromises();
    wrapper.vm.scheduled_task.task.name = 'Gift tote bag';
    wrapper.vm.scheduled_task.scheduled_at = '2026-03-31';
    wrapper.vm.scheduled_task.assigned_user = {
      type: 'user',
      uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
      id: 1,
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
    };
    wrapper.vm.scheduled_task.associated_contact = { id: 1185713562 };

    wrapper.vm.saveTask();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      SCHEDULED_TASK_ROUTE,
      expect.objectContaining({
        assigned_user_id: expect.objectContaining({
          type: 'user',
          uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
        }),
        type: 'user',
      })
    );
  });
});

describe('Comments', () => {
  let mockMessage;

  beforeEach(() => {
    jest.clearAllMocks();
    global.confirm = jest.fn().mockReturnValue(true);
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderTasksSidebar = async (
    getHandler = () => scheduledTaskWithComments()
  ) => {
    setupIntegrationsAuthAxiosGet({
      [SCHEDULED_TASK_ROUTE]: getHandler,
    });
    setupIntegrationsAuthAxiosPost({
      comments: (_url, _config, body) => ({
        message: 'Comment saved.',
        comments: [createComment({ body: body.body })],
      }),
    });
    setupIntegrationsAuthAxiosDelete({
      [COMMENT_ROUTE]: { message: 'Comment deleted.' },
    });

    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          id: USER_ID,
          initials: 'TU',
        },
      },
    });
    mockMessage = mocksOpts.mocks.$message;

    render(TasksSidebar, {
      props: { scheduledTaskId: 1 },
      ...mocksOpts,
    });

    await flushPromises();

    return mocksOpts;
  };

  it('renders a posted comment with author initials and timestamp', async () => {
    const user = userEvent.setup();
    const newCommentBody = 'Follow up tomorrow';

    await renderTasksSidebar();

    const textarea = screen.getByPlaceholderText('Add a comment');
    await user.click(textarea);
    await user.type(textarea, newCommentBody);
    await user.click(screen.getByRole('button', { name: 'Comment' }));

    await waitFor(() => {
      expect(screen.getByText(newCommentBody)).toBeTruthy();
    });

    const commentRow = screen.getByText(newCommentBody).closest('.comment');
    expect(within(commentRow).getByText('TU')).toBeTruthy();
    expect(
      within(commentRow).getByText('Formatted: 2025-01-21 12:45:20')
    ).toBeTruthy();
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Comment saved.',
    });
    expect(authAxios.post).toHaveBeenCalledWith('comments', {
      commentable_type: 'BrandBot\\Models\\ScheduledTask',
      commentable_id: 1,
      user_id: USER_ID,
      body: newCommentBody,
    });
  });

  it('removes a comment from the list after the user confirms deletion', async () => {
    const user = userEvent.setup();
    const existingComment = createComment();
    let fetchCount = 0;

    await renderTasksSidebar(() => {
      fetchCount += 1;
      return fetchCount === 1
        ? scheduledTaskWithComments([existingComment])
        : scheduledTaskWithComments([]);
    });

    expect(screen.getByText('Existing comment')).toBeTruthy();

    await user.click(screen.getByRole('link', { name: 'Delete' }));

    await waitFor(() => {
      expect(screen.queryByText('Existing comment')).toBeNull();
    });

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Comment deleted.',
    });
    expect(authAxios.delete).toHaveBeenCalledWith(COMMENT_ROUTE);
  });
});

describe('Task deletion', () => {
  let mockMessage;
  let wrapper;

  beforeEach(() => {
    jest.clearAllMocks();
    global.confirm = jest.fn().mockReturnValue(true);

    setupIntegrationsAuthAxiosDelete({
      'scheduled-tasks/1': {
        message: 'Task deleted successfully',
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('deletes a task when delete button is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      [SCHEDULED_TASK_ROUTE]: scheduled_task_mock,
    });

    const mocksOpts = createDefaultMocks();
    mockMessage = mocksOpts.mocks.$message;

    wrapper = mount(TasksSidebar, {
      props: {
        scheduledTaskId: 1,
      },
      ...mocksOpts,
    });

    await flushPromises();

    await wrapper.vm.deleteTask();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('scheduled-tasks/1');
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Task deleted successfully',
    });
  });
});
