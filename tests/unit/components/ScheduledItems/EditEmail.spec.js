import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import axios from 'axios';
import EditEmail from '@/components/ScheduledItems/EditEmail.vue';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

function setupEditEmailLegacyAuthAxios({
  emailId = '123',
  mockEmailData = null,
  contactListsByTagId = {},
  subscribedCountResponse = { total_count: 0 },
  subscribedCountRejects = false,
} = {}) {
  resetIntegrationsAuthAxiosMocks();

  jest.mocked(authAxios.get).mockImplementation((url, config) => {
    // Handle emails API
    if (url === `emails/${emailId}`) {
      const emailResponse = mockEmailData || {
        id: emailId,
        name: 'Test Email',
        updated_at: '2024-01-01',
        type: 'rich',
        body: {
          children: [
            {},
            {
              children: [
                {
                  children: [
                    {
                      attributes: {
                        'css-class': 'bb-footer',
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
        subject: 'Test Subject',
        recipients: [],
        exclusions: [],
        recipients_lists: [],
        exclusions_lists: [],
        pre_header: '',
        from_name: '',
        from_address: '',
        replyto_address: '',
      };
      return Promise.resolve(createAuthAxiosResponse({ email: emailResponse }));
    }

    if (url === 'emails/editor/sections') {
      return Promise.resolve(createAuthAxiosResponse({ sections: [] }));
    }

    if (url === 'v2/contacts/lists/list-for-emails') {
      return Promise.resolve(createAuthAxiosResponse({ lists: [] }));
    }

    // Handle contact lists
    if (url === 'contacts/lists/') {
      const tagId = config?.params?.tagId;
      const contact_lists = contactListsByTagId[tagId] ?? [];
      return Promise.resolve(createAuthAxiosResponse({ contact_lists }));
    }

    if (url === 'v2/contacts/lists/subscribed-counts') {
      if (subscribedCountRejects) {
        return Promise.reject(new Error('API Error'));
      }
      return Promise.resolve(createAuthAxiosResponse(subscribedCountResponse));
    }

    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });

  // Set up POST and PUT mocks
  jest.mocked(authAxios.post).mockImplementation((url) => {
    if (url === 'emails/footer') {
      return Promise.resolve(createAuthAxiosResponse({ message: 'Footer saved' }));
    }
    return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
  });

  jest.mocked(authAxios.put).mockImplementation((url) => {
    if (url === `emails/${emailId}`) {
      return Promise.resolve(
        createAuthAxiosResponse({
          updated_at: '2024-01-01',
          message: 'Success',
          payload: {
            from_address: 'test@example.com',
            from_name: 'Test',
          },
        })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.put: ${url}`));
  });
}

describe('EditEmail.vue', () => {
  // Setup mock DOM environment
  let mocksOpts;
  const originalWindow = { ...window };
  const mockElement = {
    remove: jest.fn(),
    classList: {
      contains: jest.fn(),
    },
  };

  beforeAll(() => {
    // Mock DOM methods
    document.getElementsByClassName = jest.fn().mockReturnValue([]);
    document.removeEventListener = jest.fn();
    document.addEventListener = jest.fn();
    document.querySelector = jest.fn().mockReturnValue(mockElement);
    document.querySelectorAll = jest.fn().mockReturnValue([]);

    // Mock window methods
    window.getSelection = jest.fn().mockReturnValue({
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
    });
  });

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupEditEmailLegacyAuthAxios();
  });

  afterEach(() => {
    // Restore original window
    Object.assign(window, originalWindow);
    jest.useRealTimers();
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    document.body.innerHTML = '';
  });

  const mockEmail = {
    id: '123',
    name: 'Test Email',
    updated_at: '2024-01-01',
    type: 'rich',
    body: {
      children: [
        {},
        {
          children: [
            {
              children: [
                {
                  attributes: {
                    'css-class': 'bb-footer',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    subject: 'Test Subject',
    recipients: [],
    exclusions: [],
    recipients_lists: [],
    exclusions_lists: [],
    pre_header: '',
    from_name: '',
    from_address: '',
    replyto_address: '',
  };

  const createWrapper = async (props = {}, { skipAuthAxiosSetup = false } = {}) => {
    // Create a div to mount to
    const div = document.createElement('div');
    document.body.appendChild(div);

    // Set up API responses using authAxios pattern
    // Skip if test has already set up custom mocks (e.g., via setupEditEmailLegacyAuthAxios)
    if (!skipAuthAxiosSetup) {
      setupIntegrationsAuthAxiosGet({
        [`emails/${mockEmail.id}`]: { email: mockEmail },
        'emails/editor/sections': { sections: [] },
        'v2/contacts/lists/list-for-emails': { lists: [] },
      });

      setupIntegrationsAuthAxiosPost({
        'emails/footer': { message: 'Footer saved' },
      });

      setupIntegrationsAuthAxiosPut({
        [`emails/${mockEmail.id}`]: {
          updated_at: '2024-01-01',
          message: 'Success',
          payload: {
            from_address: 'test@example.com',
            from_name: 'Test',
          },
        },
      });
    }

    const wrapper = mount(EditEmail, {
      propsData: {
        emailId: '123',
        scheduledEmail: props.scheduledEmail || {
          name: 'Test Email',
          type: 'full',
        },
        campaignItem: props.campaignItem || {
          name: 'Test Campaign',
          type: 'email',
        },
        ...props,
      },
      ...mocksOpts,
      data() {
        return {
          email: mockEmail,
          recipients_list: [],
          exclusions_list: [],
          from_address: { id: 'test@example.com' },
          verified_emails: ['test@example.com'],
          contact_lists: [],
          body: '',
          edit_details: false,
          email_preview: null,
          currentElement: null,
          currentSection: null,
          email_sections: [],
          save_interval: null,
          confirmEditingFooter: false,
          editingFooter: false,
          loading: false,
          saving: false,
          brand_builder: false,
        };
      },
      stubs: {
        'xpl-badge': {
          template:
            '<div class="xpl-badge" :class="variant" :variant="variant"><slot></slot></div>',
          props: ['variant', 'class'],
        },
        BrandBuilder: true,
        LandingPageModal: true,
        AssetBrowserModal: true,
        EmailHeader: {
          template: '<div class="email-header"></div>',
          props: [
            'title',
            'lastUpdated',
            'saving',
            'isEditingFooter',
            'scheduledEmail',
            'campaignItem',
            'saveValidator',
            'showCompanyBrand',
          ],
        },
        ConfirmEditingFooter: true,
        SelectionBlock: true,
        EditBlock: true,
      },
      attachTo: div,
    });

    // Wait for initial API calls and data to be set
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();

    return wrapper;
  };

  const createEmailWrapper = (options = {}) =>
    createWrapper({
      scheduledEmail: { name: 'Test Email', type: 'full' },
      campaignItem: { name: 'Test Campaign', type: 'email' },
    }, options);

  it('mounts successfully', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    await nextTick();
    expect(wrapper.vm.email).toBeTruthy();
    expect(wrapper.vm.email.name).toBe('Test Email');
  });

  it('emits events from header correctly', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    // Mock the saveDetails method to avoid actual implementation. It resolves
    // to `true` to signal a successful save so closeEdit proceeds to saveBody.
    wrapper.vm.saveDetails = jest.fn().mockResolvedValue(true);
    wrapper.vm.saveBody = jest.fn().mockImplementation(() => {
      wrapper.vm.saving = true;
      return Promise.resolve();
    });
    wrapper.vm.saveFooter = jest.fn().mockResolvedValue();

    const header = wrapper.findComponent({ name: 'EmailHeader' });
    expect(header.exists()).toBe(true);

    await header.vm.$emit('close');
    await nextTick();
    expect(wrapper.vm.saving).toBe(true);

    await header.vm.$emit('close-and-queue');
    await nextTick();
    expect(wrapper.vm.saving).toBe(true);

    await header.vm.$emit('close-footer');
    await nextTick();
    expect(wrapper.vm.editingFooter).toBe(false);

    await header.vm.$emit('open-brand');
    await nextTick();
    expect(wrapper.vm.brand_builder).toBe(true);
  });

  it('passes correct data to header component', async () => {
    const scheduledEmail = {
      name: 'Scheduled Email',
      type: 'full',
    };

    const wrapper = await createWrapper({ scheduledEmail });
    const header = wrapper.findComponent({ name: 'EmailHeader' });

    expect(header.props()).toMatchObject({
      title: scheduledEmail.name,
      lastUpdated: mockEmail.updated_at,
      saving: false,
      isEditingFooter: false,
      scheduledEmail,
    });
  });

  it('updates header when brand restriction changes', async () => {
    mocksOpts.mocks.$store.state.user.current_account.brand_restriction = true;
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Scheduled Email',
        type: 'full',
      },
    });

    wrapper.vm.$store.state.user.current_account.brand_restriction = true;
    await nextTick();

    const header = wrapper.findComponent({ name: 'EmailHeader' });
    expect(header.props('showCompanyBrand')).toBe(false);
  });

  it('updates header when saving state changes', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    const initialHeader = wrapper.findComponent({ name: 'EmailHeader' });
    expect(initialHeader.exists()).toBe(true);

    await wrapper.setData({ saving: true });
    await nextTick();

    const header = wrapper.findComponent({ name: 'EmailHeader' });
    expect(header.exists()).toBe(true);
    expect(header.props('saving')).toBe(true);
  });

  it('updates header when editing footer state changes', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    const initialHeader = wrapper.findComponent({ name: 'EmailHeader' });
    expect(initialHeader.exists()).toBe(true);
    expect(initialHeader.props('isEditingFooter')).toBe(false);

    await wrapper.setData({ editingFooter: true });
    await nextTick();

    const header = wrapper.findComponent({ name: 'EmailHeader' });
    expect(header.exists()).toBe(true);
    expect(header.props('isEditingFooter')).toBe(true);
  });

  it('renders merge tags when isUIAVendor returns true', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });
    wrapper.vm.$store.getters.isUIAVendor = true;
    wrapper.vm.$store.state.user.current_account.merge_tags = [
      { id: 1, label: 'First Name', identifier: 'first_name' },
      { id: 2, label: 'Last Name', identifier: 'last_name' },
    ];

    await nextTick();

    const mergeTagsContainer = wrapper.findAll('.personalization');
    expect(mergeTagsContainer.at(0).text()).toContain('First Name');
    expect(mergeTagsContainer.at(1).text()).toContain('Last Name');
  });

  it('does not render "Last Instructor" and "Last visit date" when isUIAVendor is true', async () => {
    mocksOpts.mocks.$store.getters.isUIAVendor = true;
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    await nextTick();

    const lastInstructor = wrapper.find('[data-test-last-instructor]');
    const lastVisitDate = wrapper.find('[data-test-last-visit-date]');

    expect(lastInstructor.exists()).toBe(false);
    expect(lastVisitDate.exists()).toBe(false);
  });

  it('renders "Last Instructor" and "Last visit date" when isUIAVendor is false', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    await nextTick();

    const lastInstructor = wrapper.find('[data-test-last-instructor]');
    const lastVisitDate = wrapper.find('[data-test-last-visit-date]');

    expect(lastInstructor.exists()).toBe(true);
    expect(lastVisitDate.exists()).toBe(true);

    expect(lastInstructor.text()).toContain('Last Instructor');
    expect(lastVisitDate.text()).toContain('Last visit date');
  });

  it('does not render "Month to date visits" when isUIAVendor is true', async () => {
    mocksOpts.mocks.$store.getters.isUIAVendor = true;
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    await nextTick();

    const monthToDateVisits = wrapper.find('[data-test-month-to-date-visits]');

    expect(monthToDateVisits.exists()).toBe(false);
  });

  it('renders "Month to date visits" when isUIAVendor is false', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        name: 'Test Email',
        type: 'full',
      },
    });

    wrapper.vm.$store.getters.isUIAVendor = false;

    await nextTick();

    const monthToDateVisits = wrapper.find('[data-test-month-to-date-visits]');

    expect(monthToDateVisits.exists()).toBe(true);
  });

  it('should call v2 endpoint for contact lists', async () => {
    const wrapper = mount(EditEmail, {
      propsData: {
        emailId: '123',
        scheduledEmail: { name: 'Test', type: 'full' },
        campaignItem: { name: 'Test', type: 'email' },
      },
      ...mocksOpts,
      stubs: {
        EmailHeader: {
          template: '<div class="email-header"></div>',
          props: [
            'title',
            'lastUpdated',
            'saving',
            'isEditingFooter',
            'scheduledEmail',
            'campaignItem',
            'saveValidator',
            'showCompanyBrand',
          ],
        },
      },
    });

    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith('v2/contacts/lists/list-for-emails');
    wrapper.unmount();
  });

  it('should calculate segment counts', async () => {
    setupEditEmailLegacyAuthAxios({
      subscribedCountResponse: { total_count: 300 },
    });

    const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

    jest.useFakeTimers();
    await wrapper.setData({
      email: {
        ...mockEmail,
        recipients_lists: [
          { id: '1', name: 'Test List 1', type: 'contact_list' },
        ],
      },
    });

    await nextTick();
    await jest.runAllTimersAsync();
    jest.useRealTimers();
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/contacts/lists/subscribed-counts',
      { params: { ids: ['1'] } }
    );
    expect(wrapper.vm.totalSegmentCount).toBe(300);
  });

  it('should handle API error gracefully', async () => {
    setupEditEmailLegacyAuthAxios({ subscribedCountRejects: true });

    const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

    jest.useFakeTimers();
    await wrapper.setData({
      email: {
        ...mockEmail,
        recipients_lists: [{ id: '1', type: 'contact_list' }],
      },
    });

    await nextTick();
    await jest.runAllTimersAsync();
    jest.useRealTimers();
    await nextTick();

    expect(mocksOpts.mocks.$message).toHaveBeenCalled();
    expect(wrapper.vm.totalSegmentCount).toBe(0);
  });

  it('should not render xpl-badge when no recipients are selected', async () => {
    const wrapper = await createEmailWrapper();

    await wrapper.setData({
      email: {
        ...mockEmail,
        recipients_lists: [],
      },
    });

    await nextTick();

    const badge = wrapper.find('xpl-badge');
    expect(badge.exists()).toBe(false);
  });

  describe('segment counts with groups', () => {
    const contactListsParams = (tagId) => ({
      params: {
        page: 0,
        tagId,
        sortby: '',
        query: '',
        paginate: '',
        all: true,
        editor: '',
      },
    });

    /**
     * After jest.useFakeTimers() and setData that triggers the email watcher's 200ms setTimeout,
     * run that timer and await calculateSegmentCounts' promises, then restore real timers.
     */
    async function flushEmailWatcherSegmentCountDelay() {
      await nextTick();
      await jest.runAllTimersAsync();
      jest.useRealTimers();
      await nextTick();
    }

    it('fetches contact_list ids for groups and includes them in segment count', async () => {
      setupEditEmailLegacyAuthAxios({
        contactListsByTagId: {
          'group-1': [
            { id: 'list-a', name: 'List A' },
            { id: 'list-b', name: 'List B' },
          ],
        },
        subscribedCountResponse: { total_count: 500 },
      });

      const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

      jest.useFakeTimers();
      await wrapper.setData({
        email: {
          ...mockEmail,
          recipients_lists: [{ id: 'group-1', name: 'Group 1', type: 'group' }],
        },
      });

      await flushEmailWatcherSegmentCountDelay();

      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/',
        contactListsParams('group-1')
      );
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/contacts/lists/subscribed-counts',
        { params: { ids: ['list-a', 'list-b'] } }
      );
      expect(wrapper.vm.totalSegmentCount).toBe(500);
    });

    it('includes both direct contact_lists and group-expanded ids in segment count', async () => {
      setupEditEmailLegacyAuthAxios({
        contactListsByTagId: {
          'group-mixed': [{ id: 'from-group-mixed', name: 'From Group' }],
        },
        subscribedCountResponse: { total_count: 100 },
      });

      const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

      jest.useFakeTimers();
      await wrapper.setData({
        email: {
          ...mockEmail,
          recipients_lists: [
            { id: 'direct-1', type: 'contact_list' },
            { id: 'group-mixed', name: 'Group Mixed', type: 'group' },
          ],
        },
      });

      await flushEmailWatcherSegmentCountDelay();

      const subscribedCountCall = jest
        .mocked(authAxios.get)
        .mock.calls.find(
          ([url]) => url === 'v2/contacts/lists/subscribed-counts'
        );
      const calledIds = subscribedCountCall?.[1]?.params?.ids;
      expect(calledIds).toEqual(
        expect.arrayContaining(['direct-1', 'from-group-mixed'])
      );
      expect(calledIds).toHaveLength(2);
      expect(wrapper.vm.totalSegmentCount).toBe(100);
    });

    it('does not fetch group contact lists again when group is already in cache', async () => {
      setupEditEmailLegacyAuthAxios({
        contactListsByTagId: {
          'group-cache': [{ id: 'cached-list', name: 'Cached' }],
        },
        subscribedCountResponse: { total_count: 10 },
      });

      const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

      jest.useFakeTimers();
      await wrapper.setData({
        email: {
          ...mockEmail,
          recipients_lists: [
            { id: 'group-cache', name: 'Group Cache', type: 'group' },
          ],
        },
      });

      await flushEmailWatcherSegmentCountDelay();

      const contactListCalls = jest
        .mocked(authAxios.get)
        .mock.calls.filter(([url]) => url === 'contacts/lists/');
      const callsAfterFirstRun = contactListCalls.length;
      expect(callsAfterFirstRun).toBeGreaterThanOrEqual(1);
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/',
        contactListsParams('group-cache')
      );

      jest.mocked(authAxios.get).mockClear();
      setupEditEmailLegacyAuthAxios({
        contactListsByTagId: {
          'group-cache': [{ id: 'cached-list', name: 'Cached' }],
        },
        subscribedCountResponse: { total_count: 10 },
      });

      await wrapper.vm.calculateSegmentCounts([
        { id: 'group-cache', name: 'Group Cache', type: 'group' },
      ]);

      expect(
        jest
          .mocked(authAxios.get)
          .mock.calls.filter(([url]) => url === 'contacts/lists/')
      ).toHaveLength(0);
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/contacts/lists/subscribed-counts',
        { params: { ids: ['cached-list'] } }
      );
    });

    it('fetchGroupContactListIds returns cached ids when present', async () => {
      setupEditEmailLegacyAuthAxios();

      const wrapper = await createEmailWrapper({ skipAuthAxiosSetup: true });

      wrapper.vm.groupContactListCache.set('group-99', ['id1', 'id2']);

      const result = await wrapper.vm.fetchGroupContactListIds('group-99');

      expect(result).toEqual(['id1', 'id2']);
      expect(
        jest
          .mocked(authAxios.get)
          .mock.calls.filter(([url]) => url === 'contacts/lists/')
      ).toHaveLength(0);
    });
  });

  describe('refreshPreview', () => {
    it('calls getPreview and sets email_preview with response html', async () => {
      const wrapper = await createEmailWrapper();

      const mockHtmlResponse = '<div>Preview HTML Content</div>';
      jest.mocked(axios.post).mockResolvedValueOnce({
        data: { html: mockHtmlResponse },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });

      await wrapper.setData({
        email: {
          ...mockEmail,
          body: { children: [{ test: 'data' }] },
        },
      });

      await wrapper.vm.refreshPreview();
      await flushPromises();

      expect(axios.post).toHaveBeenCalledWith(
        'https://livepreview.brndbot.net/preview',
        { payload: JSON.stringify({ children: [{ test: 'data' }] }) }
      );
      expect(wrapper.vm.email_preview).toBe(mockHtmlResponse);
      expect(wrapper.vm.loading).toBe(false);
    });

    it('handles getPreview errors gracefully', async () => {
      const wrapper = await createEmailWrapper();

      jest.mocked(axios.post).mockRejectedValueOnce(new Error('API Error'));

      await wrapper.setData({
        email: {
          ...mockEmail,
          body: { children: [{ test: 'data' }] },
        },
      });

      await wrapper.vm.refreshPreview();
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: expect.any(Error),
      });
      expect(wrapper.vm.loading).toBe(false);
    });
  });

  describe('closeEdit recipient-list removal persistence (XPL-1348)', () => {
    /**
     * Provide a `$loading` mock so the real `saveDetails` implementation
     * (which opens a loading overlay) can run during these tests.
     */
    function mockLoading() {
      const loadingClose = jest.fn();
      const loadingFn = jest.fn(() => ({ close: loadingClose }));
      mocksOpts.mocks.$loading = loadingFn;
      mocksOpts.global.mocks.$loading = loadingFn;
      mocksOpts.global.config.globalProperties.$loading = loadingFn;
    }

    it('does not signal the editor as closed until the recipient-list removal has been saved', async () => {
      mockLoading();

      const wrapper = await createWrapper({
        scheduledEmail: { name: 'Overdue Email', type: 'full' },
      });

      // The user removed every recipient list before saving and exiting.
      await wrapper.setData({
        email: {
          ...mockEmail,
          type: 'rich',
          subject: 'Test Subject',
          recipients_lists: [],
          exclusions_lists: [],
        },
        body: '<p>body</p>',
      });

      // closeEdit() fires two PUTs: the recipient-list removal (payload contains
      // `recipients_lists`) and the body save (payload contains `body`). The
      // body save is the one whose success emits the close event that makes the
      // parent screen refetch and re-render. We make the recipient-list removal
      // resolve only on demand to mirror the heavier backend pivot re-sync.
      let resolveRecipientsSave;
      jest.mocked(authAxios.put).mockReset();
      jest.mocked(authAxios.put).mockImplementation((url, payload) => {
        if ('body' in payload) {
          return Promise.resolve(
            createAuthAxiosResponse({
              updated_at: '2024-01-02',
              message: 'Saved',
            })
          );
        }
        return new Promise((resolve) => {
          resolveRecipientsSave = () =>
            resolve(
              createAuthAxiosResponse({
                updated_at: '2024-01-02',
                message: 'Saved',
                payload: { from_address: 'test@example.com', from_name: 'Test' },
              })
            );
        });
      });

      EventBus.$emit.mockClear();

      wrapper.vm.closeEdit();
      await flushPromises();

      // The editor must not announce completion (which triggers the next screen
      // to refetch & re-render) before the recipient removal has persisted.
      expect(EventBus.$emit).not.toHaveBeenCalledWith(
        'scheduled_item.email.edit.close'
      );

      // Once the recipient-list removal is persisted, completion may be signalled.
      resolveRecipientsSave();
      await flushPromises();

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'scheduled_item.email.edit.close'
      );
    });

    it('keeps the editor open and does not close when the recipient-list removal fails to save', async () => {
      mockLoading();

      const wrapper = await createWrapper({
        scheduledEmail: { name: 'Overdue Email', type: 'full' },
      });

      // The user removed every recipient list before saving and exiting.
      await wrapper.setData({
        email: {
          ...mockEmail,
          type: 'rich',
          subject: 'Test Subject',
          recipients_lists: [],
          exclusions_lists: [],
        },
        body: '<p>body</p>',
      });

      // The recipient-list removal save (payload contains `recipients_lists`)
      // fails; the body save (payload contains `body`) would otherwise succeed
      // and emit the close event that refetches/re-renders the read-only screen.
      jest.mocked(authAxios.put).mockReset();
      jest.mocked(authAxios.put).mockImplementation((url, payload) => {
        if ('body' in payload) {
          return Promise.resolve(
            createAuthAxiosResponse({
              updated_at: '2024-01-02',
              message: 'Saved',
            })
          );
        }
        return Promise.reject('Network error');
      });

      EventBus.$emit.mockClear();
      mocksOpts.mocks.$message.mockClear();

      await wrapper.vm.closeEdit();
      await flushPromises();

      // The failure must be surfaced to the user...
      expect(mocksOpts.mocks.$message).toHaveBeenCalled();
      // ...and the editor must NOT announce completion, since the recipient-list
      // removal never persisted (doing so would re-show the stale list).
      expect(EventBus.$emit).not.toHaveBeenCalledWith(
        'scheduled_item.email.edit.close'
      );
      // The body save (whose success emits the close event) must not run.
      const bodySaveCalled = jest.mocked(authAxios.put).mock.calls.some(
        ([, payload]) => 'body' in payload
      );
      expect(bodySaveCalled).toBe(false);
    });
  });

  describe('saveFooter API coverage', () => {
    it('saves footer via API when saveFooter is called', async () => {
      resetIntegrationsAuthAxiosMocks();

      const mockEmailWithFooter = {
        ...mockEmail,
        id: '123',
        type: 'rich',
        body: {
          children: [
            { children: [] },
            {
              children: [
                {
                  children: [
                    {
                      attributes: { 'css-class': 'bb-footer footer-class-1' },
                      tagName: 'mj-wrapper',
                      content: 'Footer content',
                    },
                    {
                      attributes: { 'css-class': 'regular-content' },
                      tagName: 'mj-section',
                      content: 'Regular content',
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

      setupIntegrationsAuthAxiosGet({
        [`emails/${mockEmailWithFooter.id}`]: { email: mockEmailWithFooter },
        'emails/editor/sections': { sections: [] },
        'v2/contacts/lists/list-for-emails': { lists: [] },
        'verified-emails': { emails: [{ email: 'test@example.com', id: 1 }] },
      });

      setupIntegrationsAuthAxiosPost({
        'emails/footer': {
          message: 'Footer saved successfully',
          success: true,
        },
      });

      const wrapper = await createWrapper({
        emailId: mockEmailWithFooter.id,
      }, {
        skipAuthAxiosSetup: true,
      });

      await wrapper.setData({
        email: mockEmailWithFooter,
        editingFooter: true,
      });

      await wrapper.vm.saveFooter(true);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('emails/footer', {
        footer: [
          {
            attributes: { 'css-class': 'bb-footer footer-class-1' },
            tagName: 'mj-wrapper',
            content: 'Footer content',
          },
        ],
      });

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Footer saved successfully',
      });

      expect(wrapper.vm.editingFooter).toBe(false);
      expect(wrapper.vm.confirmEditingFooter).toBe(false);
    });

    it('handles footer save without closing editor when closeEditFooter is false', async () => {
      resetIntegrationsAuthAxiosMocks();

      const mockEmailWithFooter = {
        ...mockEmail,
        id: '456',
        type: 'rich',
        body: {
          children: [
            { children: [] },
            {
              children: [
                {
                  children: [
                    {
                      attributes: { 'css-class': 'bb-footer' },
                      tagName: 'mj-wrapper',
                      content: 'Footer',
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

      setupIntegrationsAuthAxiosGet({
        [`emails/${mockEmailWithFooter.id}`]: { email: mockEmailWithFooter },
        'emails/editor/sections': { sections: [] },
        'v2/contacts/lists/list-for-emails': { lists: [] },
        'verified-emails': { emails: [{ email: 'test@example.com', id: 1 }] },
      });

      setupIntegrationsAuthAxiosPost({
        'emails/footer': {
          message: 'Footer saved',
          success: true,
        },
      });

      const wrapper = await createWrapper({
        emailId: mockEmailWithFooter.id,
      }, {
        skipAuthAxiosSetup: true,
      });

      await wrapper.setData({
        email: mockEmailWithFooter,
        editingFooter: true,
      });

      await wrapper.vm.saveFooter(false);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('emails/footer', {
        footer: [
          {
            attributes: { 'css-class': 'bb-footer' },
            tagName: 'mj-wrapper',
            content: 'Footer',
          },
        ],
      });

      expect(wrapper.vm.editingFooter).toBe(true);
    });

    it('handles error when saving footer', async () => {
      resetIntegrationsAuthAxiosMocks();

      const mockEmailWithFooter = {
        ...mockEmail,
        id: '789',
        type: 'rich',
        body: {
          children: [
            { children: [] },
            {
              children: [
                {
                  children: [
                    {
                      attributes: { 'css-class': 'bb-footer' },
                      tagName: 'mj-wrapper',
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

      setupIntegrationsAuthAxiosGet({
        [`emails/${mockEmailWithFooter.id}`]: { email: mockEmailWithFooter },
        'emails/editor/sections': { sections: [] },
        'v2/contacts/lists/list-for-emails': { lists: [] },
        'verified-emails': { emails: [{ email: 'test@example.com', id: 1 }] },
      });

      jest.mocked(authAxios.post).mockRejectedValueOnce('Footer save failed');

      const wrapper = await createWrapper({
        emailId: mockEmailWithFooter.id,
      }, {
        skipAuthAxiosSetup: true,
      });

      await wrapper.setData({
        email: mockEmailWithFooter,
        editingFooter: true,
      });

      await wrapper.vm.saveFooter();
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Footer save failed',
      });

      expect(wrapper.vm.editingFooter).toBe(true);
    });
  });
});
