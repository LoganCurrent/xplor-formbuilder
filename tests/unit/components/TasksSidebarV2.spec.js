import { mount } from '@vue/test-utils';
import TasksSidebarV2 from '@/components/Tasks/TasksSidebarV2.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const scheduledTask = {
  id: 2809861,
  uuid: 'a2496179-0a12-4027-b93d-25c138296f6c',
  account_id: 1200,
  task_id: 2842708,
  campaign_id: null,
  plan_id: null,
  complete: false,
  associated_contact_id: 1113403484,
  assigned_user_id: null,
  assigned_type: 'user',
  created_user_id: 13480,
  last_completed_user_id: null,
  last_completed_at: null,
  scheduled_at: '2024-12-19 00:00:00',
  created_at: '2024-12-19 13:54:17',
  updated_at: '2024-12-24 10:40:49',
  deleted_at: null,
  task: {
    id: 2842708,
    uuid: '885ce2ce-3ac6-43d5-8020-1b9cb3388ddc',
    name: 'hello test',
    note: null,
    phone_call: 0,
    outcome: null,
    outcome_user_id: null,
    created_at: '2024-12-19 13:54:17',
    updated_at: '2024-12-19 13:54:17',
    deleted_at: null,
    outcome_author: null,
  },
  associated_contact: {
    id: 1113403484,
    uuid: '759566a3-31fe-4d92-a0dc-d72c8fa7bcc9',
    account_id: 1200,
    email: 'test@xplore.com',
    first_name: 'Test',
    last_name: 'Testing',
    mobile_phone: '+1 406-576-6787',
    home_phone: null,
    work_phone: null,
    brandbot_phone: '+14065766787',
    address_1: null,
    address_2: null,
    zipcode: null,
    city: null,
    country: null,
    gender: null,
    birthdate: null,
    is_prospect: 0,
    contact_method: 'email',
    referred_by: null,
    last_class_taken: null,
    last_instructor_taken: null,
    visits_mtd: null,
    email_optin: true,
    promotional_optin: true,
    status: null,
    unsubscribed_sms_at: null,
    unsubscribed_at: null,
    unsubscribed_reason: null,
    email_block: 0,
    joined_at: null,
    source: 'brandbot',
    metadata:
      '{"mindbody_id": [], "subscribed_at": "2024-12-24T10:40:34.000Z", "child_behavior": "replace"}',
    first_visit_at: null,
    last_purchase_at: null,
    last_visited_at: null,
    created_at: '2024-12-24 10:40:34',
    updated_at: '2024-12-26 14:20:39',
    deleted_at: null,
    parent_contacts: null,
    child_contacts: null,
    parent_contacts_label: 'Parents',
    child_contacts_label: 'Children',
  },
  comments: [],
  scheduled_plan: null,
  assigned_user: null,
};
describe('TasksSidebarV2.vue', () => {
  let wrapper;

  beforeAll(() => {
    jest.clearAllMocks();
  });

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      [`scheduled-tasks/${scheduledTask.id}`]: {
        scheduled_task: scheduledTask,
      },
    });

    const mountOptions = createDefaultMocks({
      featureFlags: { addAndSwitchContact: true },
    });
    const routerLinkStub = {
      template: '<a><slot /></a>',
      props: ['to'],
    };
    wrapper = mount(TasksSidebarV2, {
      ...mountOptions,
      propsData: { scheduledTaskId: scheduledTask.id },
      global: {
        ...mountOptions.global,
        stubs: {
          'router-view': true,
          RouterLink: routerLinkStub,
          'router-link': routerLinkStub,
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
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

  it('should render ellipses button, and when we click on it, dropdown menu will be shown with remove contact button', async () => {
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

  it('should render ellipses button, and when we click on it, dropdown menu will be shown with switch contact button', async () => {
    await nextTick();

    const ellipsesButton = wrapper.find('[data-testid="ellipsis-dropdown"]');

    expect(ellipsesButton.exists()).toBe(true);

    let dropdownMenu = wrapper.find('.dropdown-menu');
    expect(dropdownMenu.classes()).not.toContain('show');

    await ellipsesButton.trigger('click');

    dropdownMenu = wrapper.find('.dropdown-menu');
    expect(dropdownMenu.classes()).toContain('show');

    const removeContactButton = dropdownMenu.findAll('a').at(0).text();
    const normalized = removeContactButton.replace(/\s+/g, ' ').trim();

    expect(normalized).toContain('Switch contact');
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

  it('should close the dropdown when clicking outside of it', async () => {
    await nextTick();

    const ellipsesButton = wrapper.find('[data-testid="ellipsis-dropdown"]');
    await ellipsesButton.trigger('click');

    expect(wrapper.vm.optionsDropdown).toBe(true);
    let dropdownMenu = wrapper.find('.dropdown-menu');
    expect(dropdownMenu.classes()).toContain('show');

    const outsideElement = document.createElement('div');
    document.body.appendChild(outsideElement);

    const clickEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });

    outsideElement.dispatchEvent(clickEvent);
    await nextTick();

    // Verify dropdown is closed
    expect(wrapper.vm.optionsDropdown).toBe(false);

    document.body.removeChild(outsideElement);
  });

  it('should keep the dropdown open when clicking inside of it', async () => {
    await nextTick();

    const ellipsesButton = wrapper.find('[data-testid="ellipsis-dropdown"]');
    await ellipsesButton.trigger('click');

    expect(wrapper.vm.optionsDropdown).toBe(true);

    const dropdownElement = wrapper.vm.$refs.dropdown;
    const clickEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });

    dropdownElement.dispatchEvent(clickEvent);
    await nextTick();

    expect(wrapper.vm.optionsDropdown).toBe(true);
  });
});
