import { mount, RouterLinkStub } from '@vue/test-utils';
import PhoneCallsSidebarV2 from '@/components/Tasks/PhoneCallsSidebarV2.vue';
import SidebarActions from '@/components/Tasks/SidebarActions.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const scheduledTask = {
  id: 2842601,
  task: { name: 'Times New Romen Task IV', note: null },
  scheduled_at: '2024-09-04 00:00:00',
  assigned_user: {
    id: 12849,
    first_name: 'Fake',
    last_name: 'Slack',
    email: 'fake.slack@xplortechnologies.com',
  },
  associated_contact: {
    id: 1113403484,
    email: 'test@xplore.com',
    first_name: 'Test',
    last_name: 'Testing',
  },
};

Object.assign(global.navigator, {
  clipboard: {
    writeText: jest.fn().mockResolvedValue(undefined),
  },
});

describe('PhoneCallsSidebarV2.vue', () => {
  let wrapper;
  let mocksOpts;
  // Set up the wrapper before each test
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      [`scheduled-tasks/${scheduledTask.id}`]: {
        scheduled_task: scheduledTask,
      },
    });
    setupIntegrationsAuthAxiosPut({
      [`scheduled-tasks/${scheduledTask.id}`]: {
        message: 'Task updated successfully',
      },
    });

    mocksOpts = createDefaultMocks();

    wrapper = mount(PhoneCallsSidebarV2, {
      global: {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksOpts.global,
      },
      data() {
        return {
          scheduled_task: scheduledTask,
        };
      },
      props: {
        scheduledTaskId: scheduledTask.id,
      },
    });
  });

  // Clear all mocks after each test
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('should keep the assignee when the due date is updated', async () => {
    // Set the initial state and verify
    expect(wrapper.vm.scheduled_task.assigned_user).toEqual({
      id: 12849,
      first_name: 'Fake',
      last_name: 'Slack',
      email: 'fake.slack@xplortechnologies.com',
    });

    // Update due date
    wrapper.vm.scheduled_task.scheduled_at = '2024-09-06'; // Updated date

    // Directly call saveDueDate to ensure it triggers the API call
    await wrapper.vm.saveDueDate();

    // Check if the API call was made
    expect(authAxios.put).toHaveBeenCalledWith(
      'scheduled-tasks/2842601',
      expect.objectContaining({
        scheduled_at: '2024-09-06',
        assigned_user_id: expect.objectContaining({
          id: 12849,
          first_name: 'Fake',
          last_name: 'Slack',
          email: 'fake.slack@xplortechnologies.com',
        }),
      })
    );
  });

  it('sets assigned_user_id.type to "group" when taskGroupAssigneeTypeFix is true and assignee type is group', async () => {
    const groupAssignee = {
      type: 'group',
      uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
      name: 'Studio Manager',
      email: 'Studio Manager + Studio Account',
    };
    const mocksWithFlag = createDefaultMocks({
      featureFlags: { taskGroupAssigneeTypeFix: true },
    });
    const wrapperWithFlag = mount(PhoneCallsSidebarV2, {
      global: {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksWithFlag.global,
      },
      data() {
        return {
          scheduled_task: {
            ...scheduledTask,
            assigned_user: groupAssignee,
          },
        };
      },
      props: { scheduledTaskId: scheduledTask.id },
    });

    await wrapperWithFlag.vm.saveTask();

    expect(authAxios.put).toHaveBeenCalledWith(
      `scheduled-tasks/${scheduledTask.id}`,
      expect.objectContaining({
        assigned_user_id: expect.objectContaining({
          type: 'group',
          uuid: groupAssignee.uuid,
        }),
      })
    );
    wrapperWithFlag.unmount();
  });

  it('does not set assigned_user_id.type when taskGroupAssigneeTypeFix is false and assignee has uuid', async () => {
    const groupAssignee = {
      uuid: 'dfa43dda-27cc-4efa-8455-c72ffbf758f3',
      name: 'Studio Manager',
      email: 'Studio Manager + Studio Account',
    };
    wrapper.vm.scheduled_task.assigned_user = groupAssignee;
    await wrapper.vm.saveTask();

    const calls = jest.mocked(authAxios.put).mock.calls;
    const lastCall = calls[calls.length - 1];
    expect(lastCall[1].assigned_user_id).toBeDefined();
    expect(lastCall[1].assigned_user_id.type).toBeUndefined();
  });

  it('calls copyToClipboard with the correct email when the copy icon is clicked', async () => {
    const copyToClipboard = jest.spyOn(navigator.clipboard, 'writeText');
    await nextTick();
    const emailCopyIcon = wrapper.find('[data-testid="copy-icon"]');
    await emailCopyIcon.trigger('click');
    expect(copyToClipboard).toHaveBeenCalledWith(
      scheduledTask.associated_contact.email
    );
  });

  it('should render Delete Task button in the buttons-container div', async () => {
    await nextTick();
    const containerDiv = wrapper.find('[data-testid="buttons-container"]');
    expect(containerDiv.exists()).toBe(true);

    const deleteTaskBtn = containerDiv.find('.delete-task-btn');
    expect(deleteTaskBtn.exists()).toBe(true);
    expect(deleteTaskBtn.text()).toContain('Delete Task');
  });

  it('should render ellipses button and dropdown menu with remove contact button', async () => {
    await nextTick();
    const ellipsesButton = wrapper.find('[data-testid="ellipsis-dropdown"]');
    expect(ellipsesButton.exists()).toBe(true);

    let dropdownMenu = wrapper.find('.dropdown-menu');
    expect(dropdownMenu.classes()).not.toContain('show');

    await ellipsesButton.trigger('click');

    dropdownMenu = wrapper.find('.dropdown-menu');
    expect(dropdownMenu.classes()).toContain('show');

    const removeContactButton = dropdownMenu.findAll('a').at(1).text();
    expect(removeContactButton).toContain('Remove contact');
  });

  it('should not render the user profile icon inside meta-detail div', async () => {
    await nextTick();
    const metaDetail = wrapper.find('div.meta-detail');
    const userIcons = metaDetail
      .findAllComponents(ApolloIcon)
      .filter((w) => w.props('icon') === 'user');
    expect(userIcons.length).toBe(0);
  });

  it('should render the open new tab icon next to the contact name', async () => {
    const nameDetailDiv = wrapper.find('.name-detail');
    expect(nameDetailDiv.exists()).toBe(true);

    const externalLinkIcon = nameDetailDiv.findComponent(ApolloIcon);
    expect(externalLinkIcon.exists()).toBe(true);
    expect(externalLinkIcon.props('icon')).toBe('arrow-diagonal-out-2');
  });

  it('should call toggleStatus when Mark Complete is clicked in the buttons-container', async () => {
    await nextTick();
    const containerDiv = wrapper.find('[data-testid="buttons-container"]');
    expect(containerDiv.exists()).toBe(true);
    const completeTaskBtn = containerDiv.find(
      '[data-testid="mark-complete-btn"]'
    );
    expect(completeTaskBtn.exists()).toBe(true);
    expect(completeTaskBtn.text()).toContain('Mark Complete');
    const sidebarActions = wrapper.findComponent(SidebarActions);
    await completeTaskBtn.trigger('click');
    await nextTick();
    expect(sidebarActions.emitted('toggle-status')).toBeTruthy();
  });
});
