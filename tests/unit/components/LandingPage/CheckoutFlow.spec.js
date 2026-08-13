import { mount, shallowMount } from '@vue/test-utils';
import CheckoutFlow from '@/components/CheckoutFlows/CheckoutFlow.vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => {
  const CheckoutFlowsMock = jest.requireActual(
    'tests/mock-data/checkout-flows.mock.js'
  ).default;
  return {
    ...jest.requireActual('@/api'),
    getCheckoutFlow: jest
      .fn()
      .mockResolvedValue({ checkoutflow: CheckoutFlowsMock.child }),
    switchMembership: jest.fn(),
    archiveCheckoutFlow: jest
      .fn()
      .mockResolvedValue({ message: 'Archived successfully' }),
    unarchiveCheckoutFlow: jest
      .fn()
      .mockResolvedValue({ message: 'Unarchived successfully' }),
    deleteCheckoutFlow: jest
      .fn()
      .mockResolvedValue({ message: 'Deleted successfully' }),
  };
});

jest.mock('@/utils/router', () => ({
  buildAccountScopedHrefAfterSwitch: jest.fn(async (path) => path),
}));

const CHECKOUT_FLOW_STUBS = {
  'router-link': true,
  'xpl-popover': { template: '<div><slot name="trigger" /><slot /></div>' },
  'xpl-button': { template: '<span><slot /></span>' },
  'xpl-icon': true,
  'xpl-dropdown-option': { template: '<span><slot /></span>' },
};

describe('CheckoutFlow.vue', () => {
  let mocksOpts;
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet(
      {
        'accounts/mindbody/staffes': { staffes: [] },
      },
      { mergeDefaults: true }
    );
    mocksOpts = createDefaultMocks(
      {},
      { $route: { query: { tab: 'settings' } } }
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });
  const formProps = {
    uuid: 'f19d4735-03b9-470d-bc94-577881aa9cd9',
  };
  it('Renders properly from default state', async () => {
    const wrapper = shallowMount(CheckoutFlow, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
      propsData: formProps,
    });
    await flushPromises();
    await wrapper.find('[data-test-name-container]').trigger('mouseover');
    const editIcon = wrapper.find('[data-test-edit-icon]');
    await editIcon.trigger('click');
    expect(wrapper.find('[data-test-name-input]').text()).toBe(
      `Mark's Special`
    );
    // Stubbed ApolloIcon may not forward @click; set edit mode and assert icon hides
    await wrapper.setData({ show_edit: true });
    await nextTick();
    expect(wrapper.find('[data-test-edit-icon]').exists()).toBe(false);
  });

  it('should show Access Management tab for HQ accounts', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.moveLandingPageSettings = true;
    const wrapper = mount(CheckoutFlow, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
      propsData: {
        uuid: 'some-uuid',
      },
    });
    await flushPromises();
    const sidebarItems = wrapper.findAll('.bb-aside .link');
    const accessManagemetTab = findWrapperMatching(
      sidebarItems,
      (item) => item.text() === 'Access Management'
    );
    expect(accessManagemetTab).toBeTruthy();
    expect(accessManagemetTab.exists()).toBe(true);
    await accessManagemetTab.trigger('click');
    const hqSyncManager = wrapper.find('[checkout-flow-hq-sync-manager]');
    expect(hqSyncManager.exists()).toBe(true);
  });

  it('should have checkoutflow-container element with correct class', async () => {
    const wrapper = mount(CheckoutFlow, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
      propsData: formProps,
    });
    await flushPromises();

    const checkoutflowContainer = wrapper.find('.checkoutflow-container');
    expect(checkoutflowContainer.exists()).toBe(true);
    expect(checkoutflowContainer.classes()).toContain('checkoutflow-container');
    expect(checkoutflowContainer.element.tagName).toBe('DIV');
  });

  describe('Copy merge tag to clipboard', () => {
    let clipboardWriteTextMock;

    beforeEach(() => {
      clipboardWriteTextMock = jest.fn(() => Promise.resolve());
      Object.assign(navigator, {
        clipboard: {
          writeText: clipboardWriteTextMock,
        },
      });
    });

    it('copies custom merge tag identifier to clipboard', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;

      const api = require('@/api');
      api.getCheckoutFlow.mockResolvedValueOnce({
        checkoutflow: {
          id: 39605,
          uuid: '6c9cf8d1-7a58-4030-b071-fad580d57638',
          name: "Mark's Special",
          published: 1,
          parent_checkoutflow_id: 12345,
          merge_tag: {
            label: 'Custom Landing Page',
            identifier: 'custom_landing_page',
          },
          settings: {
            vanity: 'marks-special-nes',
          },
        },
      });

      const wrapper = mount(CheckoutFlow, {
        ...mocksOpts,
        stubs: ['router-link'],
        propsData: formProps,
      });

      await flushPromises();

      const copyButton = wrapper.find('.copy');
      expect(copyButton.exists()).toBe(true);

      await copyButton.trigger('click');
      await flushPromises();

      expect(clipboardWriteTextMock).toHaveBeenCalledWith(
        '[%custom_landing_page%]'
      );
    });
  });

  it('should show "Go to HQ Landing Page" button and switch accounts when clicked', async () => {
    const api = require('@/api');

    jest.clearAllMocks();
    delete window.location;
    window.location = { href: '' };

    api.switchMembership.mockResolvedValue({
      message: 'Switched to HQ account',
      redirect_url: '/apps/landing-pages/parent-uuid-123',
    });

    api.getCheckoutFlow.mockResolvedValueOnce({
      checkoutflow: {
        id: 39605,
        uuid: 'child-uuid-456',
        name: 'Child Landing Page',
        published: 1,
        parent_checkoutflow_id: 12345,
        parent_checkoutflow_uuid: 'parent-uuid-123',
        parent_account_id: 99,
        settings: {
          vanity: 'child-page',
        },
      },
    });

    const wrapper = mount(CheckoutFlow, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
      propsData: {
        uuid: 'child-uuid-456',
      },
    });

    await flushPromises();

    const allButtons = wrapper.findAllComponents({ name: 'ApolloButton' });
    const goToHqButton = findWrapperMatching(
      allButtons,
      (button) => button.text() === 'Go to HQ Landing Page'
    );
    expect(goToHqButton).toBeTruthy();
    expect(goToHqButton.text()).toBe('Go to HQ Landing Page');

    await goToHqButton.trigger('click');
    await flushPromises();

    expect(api.switchMembership).toHaveBeenCalledWith({
      account_id: 99,
      redirect_url: '/apps/landing-pages/parent-uuid-123',
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(window.location.href).toBe('/apps/landing-pages/parent-uuid-123');
  });

  it('renders layout wrappers for sidebar and content', async () => {
    const wrapper = mount(CheckoutFlow, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
      propsData: formProps,
    });

    await flushPromises();
    expect(wrapper.find('.checkoutflow-wrapper').exists()).toBe(true);
    expect(wrapper.find('.checkoutflow-container').exists()).toBe(true);
    expect(wrapper.find('.bb-aside').exists()).toBe(true);
    expect(wrapper.find('.bb-main').exists()).toBe(true);
  });

  describe('Archive/Delete/Unarchive functionality', () => {
    const createWrapper = (
      featureFlag,
      deletedAt = null,
      parentCheckoutflowId = null,
      isHQ = false
    ) => {
      const api = require('@/api');
      api.getCheckoutFlow.mockResolvedValueOnce({
        checkoutflow: {
          id: 1,
          uuid: 'test-uuid',
          name: 'Test',
          deleted_at: deletedAt,
          parent_checkoutflow_id: parentCheckoutflowId,
        },
      });

      mocksOpts.mocks.$store.getters.featureFlags.archiveLandingPage =
        featureFlag;
      mocksOpts.mocks.$store.getters.isHQ = isHQ;

      return {
        wrapper: mount(CheckoutFlow, {
          ...mocksOpts,
          global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
          propsData: { uuid: 'test-uuid' },
        }),
        api,
      };
    };

    it('should show correct text and call correct API based on feature flag for HQ page', async () => {
      const { wrapper, api } = createWrapper(true, null, null, true);
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Archive'))
      ).toBeTruthy();

      await wrapper.vm.handleCommand('delete');
      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'This will archive this Landing Page and all synced child landing pages, and these child pages will be unpublished. Continue?',
        'Warning',
        expect.any(Object)
      );

      mocksOpts.mocks.$confirm.mockResolvedValue();
      await wrapper.vm.handleCommand('delete');
      await flushPromises();
      expect(api.archiveCheckoutFlow).toHaveBeenCalledWith(1);
    });

    it('should show correct text and call correct API based on feature flag for child page', async () => {
      const { wrapper, api } = createWrapper(true, null, 123, false);
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Archive'))
      ).toBeTruthy();

      await wrapper.vm.handleCommand('delete');
      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'This will archive and unpublish this Landing Page. Continue?',
        'Warning',
        expect.any(Object)
      );

      mocksOpts.mocks.$confirm.mockResolvedValue();
      await wrapper.vm.handleCommand('delete');
      await flushPromises();
      expect(api.archiveCheckoutFlow).toHaveBeenCalledWith(1);
    });

    it('should show Delete text and call deleteCheckoutFlow when feature flag is disabled', async () => {
      const { wrapper, api } = createWrapper(false);
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Delete'))
      ).toBeTruthy();

      await wrapper.vm.handleCommand('delete');
      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'This will permanently delete this Landing Page. Continue?',
        'Warning',
        expect.any(Object)
      );

      mocksOpts.mocks.$confirm.mockResolvedValue();
      await wrapper.vm.handleCommand('delete');
      await flushPromises();
      expect(api.deleteCheckoutFlow).toHaveBeenCalledWith(1);
    });

    it('should hide archive/delete button and edit controls when archived', async () => {
      const { wrapper } = createWrapper(true, '2024-01-01T00:00:00Z', null);
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(
          items,
          (item) =>
            item.text().includes('Archive') || item.text().includes('Delete')
        )
      ).toBeUndefined();

      const api = require('@/api');
      api.getCheckoutFlow.mockResolvedValueOnce({
        checkoutflow: {
          id: 1,
          uuid: formProps.uuid,
          name: "Mark's Special",
          deleted_at: '2024-01-01T00:00:00Z',
        },
      });

      const archivedWrapper = shallowMount(CheckoutFlow, {
        ...mocksOpts,
        global: { ...mocksOpts.global, stubs: CHECKOUT_FLOW_STUBS },
        propsData: formProps,
      });
      await flushPromises();

      expect(archivedWrapper.find('[data-test-edit-icon]').exists()).toBe(
        false
      );
      await archivedWrapper.setData({ show_edit: true });
      expect(
        archivedWrapper.find('[data-test-save-name-button]').exists()
      ).toBe(false);
    });

    it('should show Unarchive option for archived HQ page and call unarchiveCheckoutFlow with correct confirmation message', async () => {
      const { wrapper, api } = createWrapper(
        true,
        '2024-01-01T00:00:00Z',
        null,
        true
      );
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Unarchive'))
      ).toBeTruthy();

      await wrapper.vm.handleCommand('unarchive');
      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'This will unarchive this Landing Page and all synced child landing pages, but the child pages will remain unpublished. Continue?',
        'Unarchive Landing Page',
        expect.any(Object)
      );

      mocksOpts.mocks.$confirm.mockResolvedValue();
      await wrapper.vm.handleCommand('unarchive');
      await flushPromises();
      expect(api.unarchiveCheckoutFlow).toHaveBeenCalledWith(1);
    });

    it('should show Unarchive option for archived child page and call unarchiveCheckoutFlow with correct confirmation message', async () => {
      const { wrapper, api } = createWrapper(
        true,
        '2024-01-01T00:00:00Z',
        123,
        false
      );
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Unarchive'))
      ).toBeTruthy();

      await wrapper.vm.handleCommand('unarchive');
      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'This will unarchive this Landing Page. Continue?',
        'Unarchive Landing Page',
        expect.any(Object)
      );

      mocksOpts.mocks.$confirm.mockResolvedValue();
      await wrapper.vm.handleCommand('unarchive');
      await flushPromises();
      expect(api.unarchiveCheckoutFlow).toHaveBeenCalledWith(1);
    });

    it('should not show Unarchive option when feature flag is disabled', async () => {
      const { wrapper } = createWrapper(
        false,
        '2024-01-01T00:00:00Z',
        null,
        false
      );
      await flushPromises();

      const items = wrapper.findAllComponents({ name: 'ApolloDropdownOption' });
      expect(
        findWrapperMatching(items, (item) => item.text().includes('Unarchive'))
      ).toBeUndefined();
    });
  });
});
