import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { Forms } from 'tests/mock-data/forms';
import * as api from '@/api';
import MtFranchiseMappingHq from '@/components/Forms/Form/AdvancedOptions/MtFranchiseMappingHq.vue';
import MtVendorSyncIntegration from '@/components/Forms/Form/AdvancedOptions/MtVendorSyncIntegration.vue';
import TaskOnSubmitCard from '@/components/Forms/Form/AdvancedOptions/TaskOnSubmitCard.vue';
import FormAdvancedOneClick from '@/components/Forms/Form/FormAdvancedOneClick.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
  $off: jest.fn(),
  $once: jest.fn(),
}));

jest.mock('@/api/AuthAxios');

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  updateForm: jest.fn().mockResolvedValue({ message: 'Success' }),
  vendorIntegration: {
    get: jest.fn().mockResolvedValue({}),
    getAvailableIntegrations: jest.fn().mockResolvedValue([
      {
        id: 1,
        vendor: 'MARIANATEK',
        task: 'CREATE_USER',
        sync: true,
      },
    ]),
    create: jest.fn().mockResolvedValue({}),
    delete: jest.fn().mockResolvedValue({}),
  },
}));

describe('FormAdvancedOneClick.vue', () => {
  let propsData;
  let mocksOpts;

  const renderComponent = ({
    propsData,
    isHQ = false,
    featureFlags,
    stubs,
    stubIntegrationChildren = true,
  } = {}) => {
    mocksOpts = createDefaultMocks({
      getters: {
        isHQ,
        currentUserActiveVendor: 'marianatek',
      },
      featureFlags,
      state: {
        user: {
          current_account: {
            metadata: JSON.stringify({
              marianatek: { site: 'brandbot.dev' },
            }),
          },
        },
      },
    });
    mockStore = mocksOpts.mocks.$store;

    const extraStubs = Array.isArray(stubs)
      ? Object.fromEntries(stubs.map((name) => [name, true]))
      : stubs || {};

    const integrationStubs = stubIntegrationChildren
      ? { MtVendorSyncIntegration: true, MtFranchiseMappingHq: true }
      : {};

    return mount(FormAdvancedOneClick, {
      ...mocksOpts,
      propsData,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...integrationStubs,
          ...extraStubs,
        },
      },
    });
  };

  beforeEach(() => {
    propsData = {
      form: Forms.mt_one_click,
    };
    setupIntegrationsAuthAxiosGet(
      {
        'accounts/marianatek/linked-locations': {
          locations: [{ id: 1, name: 'test location' }],
        },
        'accounts/marianatek/credits': {
          credits: [{ id: 1, title: 'free credit' }],
        },
        'accounts/marianatek/free-child-credits': {
          credits: [{ id: 1, title: 'free credit' }],
        },
        'accounts/franchise/data-types': { parent_data: [] },
      },
      { mergeDefaults: true }
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('Renders properly from default state', async () => {
    propsData.form.redirect = {
      ...propsData.form.redirect,
      active: true,
    };
    const wrapper = renderComponent({ propsData });
    expect(wrapper).toBeTruthy();
    expect(wrapper.find('[data-test-hq-dropdwon]').exists()).toBe(false);
  });

  it('Form notification are enabled and emails are set properly', async () => {
    const wrapper = renderComponent({ propsData });
    propsData.form.redirect = {
      ...propsData.form.redirect,
      active: true,
    };

    // set a notification email recipient
    const notificationEmailInput = wrapper.find(
      '[data-test-notification-email-input]'
    );
    expect(notificationEmailInput.exists()).toBe(true);
  });

  it('Renders the mt vendor integration component by default', async () => {
    const wrapper = renderComponent({
      propsData,
      stubIntegrationChildren: false,
    });
    await flushPromises();
    expect(wrapper.findComponent(MtVendorSyncIntegration).exists()).toBe(true);
  });

  it('Renders the franchise mapping component when HQ', async () => {
    const wrapper = renderComponent({
      propsData,
      stubIntegrationChildren: false,
      isHQ: true,
      featureFlags: {
        enableMergeTagsInFormsAndWaivers: true,
      },
    });
    await flushPromises();
    expect(wrapper.findComponent(MtFranchiseMappingHq).exists()).toBe(true);
  });

  describe('Email Input and Validation', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      api.updateForm.mockResolvedValue({ message: 'Success' });
      setupIntegrationsAuthAxiosGet({
        'accounts/franchise/data-types': { parent_data: [] },
      });
    });

    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
    });

    it('renders ValidatedEmailInput when merge tags feature flag is enabled', () => {
      const wrapper = renderComponent({
        propsData,
        featureFlags: { enableMergeTagsInFormsAndWaivers: true },
        stubs: ['ValidatedEmailInput', 'MergeTagSelector'],
      });

      const validatedInput = wrapper.findComponent({
        name: 'ValidatedEmailInput',
      });
      expect(validatedInput.exists()).toBe(true);
    });

    it('renders ApolloInput when merge tags feature flag is disabled', () => {
      const wrapper = renderComponent({
        propsData,
        featureFlags: { enableMergeTagsInFormsAndWaivers: false },
      });

      const apolloInput = wrapper.find('[data-test-notification-email-input]');
      expect(apolloInput.exists()).toBe(true);
    });

    it('validates email before saving when feature flag is enabled', async () => {
      const validateSpy = jest.fn(() => true);
      const wrapper = renderComponent({
        propsData,
        featureFlags: { enableMergeTagsInFormsAndWaivers: true },
        stubs: {
          ValidatedEmailInput: {
            template: '<div></div>',
            methods: { validate: validateSpy },
          },
          MergeTagSelector: true,
        },
      });

      await wrapper.vm.saveNotification();

      expect(validateSpy).toHaveBeenCalled();
    });

    it('prevents save and shows error when validation fails', async () => {
      const validateSpy = jest.fn(() => false);
      const wrapper = renderComponent({
        propsData,
        featureFlags: { enableMergeTagsInFormsAndWaivers: true },
        stubs: {
          ValidatedEmailInput: {
            template: '<div></div>',
            methods: { validate: validateSpy },
          },
          MergeTagSelector: true,
        },
      });

      await wrapper.vm.saveNotification();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Please fix email validation errors before saving',
      });
      expect(api.updateForm).not.toHaveBeenCalled();
    });

    it('includes mergeTags in save payload when feature flag is enabled', async () => {
      const validateSpy = jest.fn(() => true);
      const wrapper = renderComponent({
        propsData,
        featureFlags: { enableMergeTagsInFormsAndWaivers: true },
        stubs: {
          ValidatedEmailInput: {
            template: '<div></div>',
            methods: { validate: validateSpy },
          },
          MergeTagSelector: true,
        },
      });

      wrapper.vm.notification.email = 'test@example.com';
      wrapper.vm.notification.mergeTags = ['tag1', 'tag2'];

      await wrapper.vm.saveNotification();

      expect(api.updateForm).toHaveBeenCalledWith(
        propsData.form.id,
        expect.objectContaining({
          settings: expect.objectContaining({
            notification: expect.objectContaining({
              mergeTags: ['tag1', 'tag2'],
            }),
          }),
        })
      );
    });
  });

  it('disables notification save button when form is archived', async () => {
    const archivedForm = {
      ...Forms.mt_one_click,
      deleted_at: '2024-11-22T09:09:11.680Z',
    };

    const wrapper = renderComponent({
      propsData: { form: archivedForm },
    });

    await flushPromises();

    const notificationSaveButton = wrapper
      .findAllComponents(ApolloButton)
      .find((c) => c.attributes('data-test-notification-save') !== undefined);
    expect(notificationSaveButton.props('disabled')).toBeTruthy();
  });

  describe('TaskOnSubmitCard', () => {
    const USER_ASSIGNEE = {
      id: 13158,
      uuid: '896dc8e8-ea5c-46fa-9a9d-d9812ca447d1',
      email: 'user_one@example.com',
    };

    const GROUP_ASSIGNEE = {
      id: 655,
      uuid: 'cdf6151d-e973-4c68-8fa6-00a842f9dd64',
      email: 'Sales Team',
      synced_accounts_count: 5,
    };

    const TEAM_MEMBERS_RESPONSE = {
      members: [USER_ASSIGNEE],
      multi: [
        { name: 'Users', group: [USER_ASSIGNEE] },
        { name: 'Groups', group: [GROUP_ASSIGNEE] },
      ],
    };

    let taskMocksOpts;

    const mountTaskCard = (formOverrides = {}) =>
      mount(TaskOnSubmitCard, {
        ...taskMocksOpts,
        propsData: {
          form: {
            ...Forms.mt_one_click,
            settings: {},
            ...formOverrides,
          },
        },
      });

    const saveTask = async (
      wrapper,
      { taskName = 'Follow up', assignee = null } = {}
    ) => {
      wrapper.vm.taskName = taskName;
      wrapper.vm.selectedAssignee = assignee;
      await wrapper.vm.save();
      await flushPromises();
    };

    beforeEach(() => {
      jest.clearAllMocks();
      setupIntegrationsAuthAxiosGet({
        'accounts/team': TEAM_MEMBERS_RESPONSE,
      });
      api.updateForm.mockResolvedValue('Saved');
      taskMocksOpts = createDefaultMocks();
    });

    it('opens rich text editor on task note interaction and passes toolbar options', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      expect(wrapper.find('[data-test-task-note-editor]').exists()).toBe(false);
      const taskNoteInput = wrapper.find('[data-test-task-note-input]');
      expect(taskNoteInput.exists()).toBe(true);

      await taskNoteInput.trigger('focus');
      await flushPromises();

      const rte = wrapper.findComponent({ name: 'BBRichTextEditor' });
      expect(rte.exists()).toBe(true);
      expect(rte.props('toolbar')).toEqual({
        bold: true,
        italic: true,
        underline: false,
        link: true,
        bulletList: true,
        orderedList: true,
      });
    });

    it('does not call updateForm when the task form is submitted', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      await wrapper.find('[data-test-task-note-input]').trigger('focus');
      await flushPromises();

      await wrapper.find('form.bb-form').trigger('submit');
      await flushPromises();

      expect(api.updateForm).not.toHaveBeenCalled();
    });

    it('renders task note as rich text in read-only mode', async () => {
      const wrapper = mountTaskCard({
        access: 'READ_ONLY',
        settings: {
          task_on_submit: {
            task_name: 'Existing',
            task_note: '<p><strong>Note</strong></p>',
            assigned_user_id: null,
          },
        },
      });
      await flushPromises();

      const readonly = wrapper.find('[data-test-task-note-readonly]');
      expect(readonly.exists()).toBe(true);
      expect(readonly.html()).toContain('<strong>Note</strong>');
      expect(wrapper.find('[data-test-task-note-editor]').exists()).toBe(false);
    });

    it('saves rich-text HTML when task note has content', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      wrapper.vm.taskNote = '<p><strong>Hi</strong> there</p>';
      await saveTask(wrapper);

      expect(api.updateForm).toHaveBeenCalledWith(
        Forms.mt_one_click.id,
        expect.objectContaining({
          settings: {
            task_on_submit: expect.objectContaining({
              task_note: '<p><strong>Hi</strong> there</p>',
            }),
          },
        })
      );
    });

    it('normalizes empty rich-text HTML to null when saving', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      wrapper.vm.taskNote = '<p></p>';
      await saveTask(wrapper);

      expect(api.updateForm).toHaveBeenCalledWith(
        Forms.mt_one_click.id,
        expect.objectContaining({
          settings: {
            task_on_submit: expect.objectContaining({
              task_note: null,
            }),
          },
        })
      );
    });

    it('strips script and style content from task note preview text', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      wrapper.vm.taskNote =
        '<style>body{}</style><p>Hello</p><script>alert(1)</script></script >';

      expect(wrapper.vm.taskNotePreview).toBe('Hello');
    });

    it('omits assigned_type when saving without an assignee', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      await saveTask(wrapper);

      expect(api.updateForm).toHaveBeenCalledWith(
        Forms.mt_one_click.id,
        expect.objectContaining({
          settings: {
            task_on_submit: expect.objectContaining({
              task_name: 'Follow up',
              task_note: null,
              assigned_user_id: null,
            }),
          },
        })
      );

      const { task_on_submit: payload } =
        api.updateForm.mock.calls[0][1].settings;
      expect(payload.assigned_type).toBeUndefined();
      expect(JSON.parse(JSON.stringify(payload))).not.toHaveProperty(
        'assigned_type'
      );
      expect(EventBus.$emit).toHaveBeenCalledWith('form:refresh');
    });

    it('sets assigned_type to user when saving with a user assignee', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      await saveTask(wrapper, { assignee: USER_ASSIGNEE });

      expect(api.updateForm).toHaveBeenCalledWith(Forms.mt_one_click.id, {
        settings: {
          task_on_submit: {
            task_name: 'Follow up',
            task_note: null,
            assigned_user_id: USER_ASSIGNEE.id,
            assigned_type: 'user',
          },
        },
      });
    });

    it('sets assigned_type to group when saving with a group assignee', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      await saveTask(wrapper, { assignee: GROUP_ASSIGNEE });

      expect(api.updateForm).toHaveBeenCalledWith(Forms.mt_one_click.id, {
        settings: {
          task_on_submit: {
            task_name: 'Follow up',
            task_note: null,
            assigned_user_id: GROUP_ASSIGNEE.id,
            assigned_type: 'group',
          },
        },
      });
    });

    it('renders synced-account label for group options when isHQ is true', async () => {
      const wrapper = mountTaskCard();
      await flushPromises();

      const groupChoice = wrapper.vm.assigneeChoices.find(
        (choice) => choice.groupName === 'Groups'
      );
      expect(groupChoice).toBeDefined();
      expect(groupChoice.options[0].label).toBe(
        'Sales Team (5 Synced Accounts)'
      );
    });

    it('clears task_on_submit when remove task is clicked', async () => {
      const wrapper = mountTaskCard({
        settings: {
          task_on_submit: {
            task_name: 'Existing',
            task_note: null,
            assigned_user_id: null,
          },
        },
      });
      await flushPromises();

      await wrapper.vm.removeTask();
      await flushPromises();

      expect(api.updateForm).toHaveBeenCalledWith(Forms.mt_one_click.id, {
        settings: { task_on_submit: null },
      });
      expect(wrapper.vm.savedConfig).toBeNull();
      expect(wrapper.vm.taskName).toBe('');
    });
  });
});
