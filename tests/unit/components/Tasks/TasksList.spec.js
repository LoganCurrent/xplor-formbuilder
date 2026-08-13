import EmailOff from '@/components/Tasks/Icons/EmailOff.vue';
import EmailOn from '@/components/Tasks/Icons/EmailOn.vue';
import PhoneOff from '@/components/Tasks/Icons/PhoneOff.vue';
import PhoneOn from '@/components/Tasks/Icons/PhoneOn.vue';
import PhoneCallsSidebarV2 from '@/components/Tasks/PhoneCallsSidebarV2.vue';
import TasksList from '@/components/Tasks/TasksList.vue';
import TasksSidebarV2 from '@/components/Tasks/TasksSidebarV2.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
const MOCKED_TASKS = [
  {
    task_id: 2810321,
    task_internal_id: 2843596,
    task_name: 'Test',
    phone_call: 0,
    task_complete: 0,
    contact_id: 1113497992,
    first_name: 'Michael',
    last_name: 'Jordan',
    promotional_optin: null,
    email_optin: 1,
    brandbot_phone: null,
    unsubscribed_sms_at: null,
    campaign_id: null,
    campaign_name: 'Test Campaign',
  },
  {
    task_id: 2810322,
    task_internal_id: 2843597,
    task_name: 'Test',
    phone_call: 0,
    task_complete: 0,
    contact_id: 1113497992,
    first_name: 'Michael',
    last_name: 'Jordan',
    promotional_optin: null,
    email_optin: 1,
    brandbot_phone: null,
    unsubscribed_sms_at: null,
    campaign_id: null,
    campaign_name: null,
  },
];

describe('TasksList', () => {
  let wrapper;
  beforeEach(() => {
    wrapper = mount(TasksList, {
      ...createDefaultMocks({
        state: { user: { current_account: { is_child: false } } },
      }),
      stubs: {
        'xpl-list': true,
        PhoneOn,
        PhoneOff,
        EmailOn,
        EmailOff,
        PhoneCallsSidebarV2,
        TasksSidebarV2,
      },
    });
  });
  it('renders completed and total numbers', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS,
    });
    await nextTick();

    const infoNumbers = wrapper.find('.info-numbers');
    expect(infoNumbers.exists()).toBe(true);
    expect(infoNumbers.text()).toBe('0 out of 3 complete');
  });

  it('should render 2 list items for 2 tasks', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS,
    });
    await nextTick();

    const listItems = wrapper.findAll('[data-test-list-item]');
    expect(listItems.length).toBe(2);
  });

  it('renders checkmark icon for completed task', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS,
    });
    await nextTick();

    const completed = wrapper.findAll('[data-test-task-completed]');
    expect(completed.length).toBe(0);
    const notCompleted = wrapper.findAll('[data-test-task-not-completed]');
    expect(notCompleted.length).toBe(2);
  });

  it('renders empty circle for not completed task', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS.map((task) => ({ ...task, task_complete: 1 })),
    });
    await nextTick();

    const completed = wrapper.findAll('[data-test-task-completed]');
    expect(completed.length).toBe(2);
    const notCompleted = wrapper.findAll('[data-test-task-not-completed]');
    expect(notCompleted.length).toBe(0);
  });

  it('renders email on icon and phone off icon for mocked tasks', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS,
    });
    await nextTick();

    const emailOn = wrapper.find('[data-test-email-on]');
    expect(emailOn.exists()).toBe(true);

    const phoneOff = wrapper.find('[data-test-phone-off]');
    expect(phoneOff.exists()).toBe(true);
  });

  it('renders campaign name for first task and - for second task', async () => {
    wrapper.setProps({
      loading: false,
      completed: 0,
      total: 3,
      tasks: MOCKED_TASKS,
    });
    await nextTick();

    const listItems = wrapper.findAll('.campaign-name');
    expect(listItems[0].exists()).toBe(true);
    expect(listItems[0].text()).toBe('Test Campaign');

    expect(listItems[1].exists()).toBe(true);
    expect(listItems[1].text()).toBe('-');
  });
});
