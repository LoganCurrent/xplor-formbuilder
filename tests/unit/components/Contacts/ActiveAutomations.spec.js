import authAxios from '@/api/AuthAxios';
import ActiveAutomations from '@/components/Contacts/ActiveAutomations.vue';
import DoNotDisturbModal from '@/components/Campaigns/Campaign/DoNotDisturbModal.vue';
import { mount, shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ActiveAutomations.vue', () => {
  let wrapper;
  const contactUuid = 'test-uuid-123';
  const contactId = 1;
  const mockCampaigns = [
    {
      id: 1,
      uuid: 'uuid-1',
      name: 'Automation 1',
      dnd_start: null,
      dnd_until: null,
      in_dnd_mode: false,
    },
    {
      id: 2,
      uuid: 'uuid-2',
      name: 'Automation 2',
      dnd_start: null,
      dnd_until: '2025-12-31',
      in_dnd_mode: false,
    },
    {
      id: 3,
      uuid: 'uuid-3',
      name: 'Automation 3',
      dnd_start: '2025-11-31',
      dnd_until: '2025-12-31',
      in_dnd_mode: true,
    },
    {
      id: 4,
      uuid: 'uuid-4',
      name: 'Automation 4',
      dnd_start: '2025-11-31',
      dnd_until: null,
      in_dnd_mode: true,
    },
  ];

  const createWrapper = (mountFn = shallowMount) => {
    const mocksOpts = createDefaultMocks();
    return mountFn(ActiveAutomations, {
      propsData: { contactUuid, contactId },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
      },
      data() {
        return {
          showDoNotDisturbModal: false,
          showUnmuteDoNotDisturbModal: false,
          activeAutomation: null,
        };
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: [] },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders the component', () => {
    wrapper = createWrapper();
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.active-automations-container').exists()).toBe(true);
  });
  it('loads contact campaigns via authAxios on mount', () => {
    wrapper = createWrapper();
    expect(authAxios.get).toHaveBeenCalledTimes(1);
    expect(authAxios.get).toHaveBeenCalledWith(
      `contacts/${contactUuid}/campaigns`
    );
  });
  it('displays loading state initially', () => {
    jest.mocked(authAxios.get).mockImplementation(() => new Promise(() => {}));
    wrapper = createWrapper();
    expect(wrapper.find('.loading-message').text()).toContain(
      'Loading automations...'
    );
  });
  it('displays error state if API call fails', async () => {
    const errorMsg = 'Failed to load automations';
    jest.mocked(authAxios.get).mockRejectedValue(new Error('API Error'));
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();
    expect(wrapper.find('.error-message').exists()).toBe(true);
    expect(wrapper.find('.error-message').text()).toContain(errorMsg);
  });
  it('displays "No active automations" when API returns empty array', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: [] },
    });
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();
    expect(wrapper.find('.empty-message').text()).toContain(
      'No active automations'
    );
    expect(wrapper.find('.automations-list').exists()).toBe(false);
  });
  it('renders automation items when API returns data', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    expect(wrapper.find('.automations-list').exists()).toBe(true);
    const automationItems = wrapper.findAll('.automation-item');
    expect(automationItems.length).toBe(4);

    expect(automationItems.at(0).text()).toBe(mockCampaigns[0].name);
    expect(automationItems.at(1).text()).toBe(mockCampaigns[1].name);
  });
  it('toggles the menu when trigger is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    const menuTriggers = wrapper.findAll('.automation-menu-trigger');
    expect(wrapper.findAll('.automation-menu').length).toBe(0);

    await menuTriggers.at(0).trigger('click');
    const menus = wrapper.findAll('.automation-menu');
    expect(menus.length).toBe(1);

    await menuTriggers.at(1).trigger('click');
    expect(wrapper.findAll('.automation-menu').length).toBe(1);
  });
  it('shows DND status for automations with do_not_disturb_until', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    expect(wrapper.find('.automations-list').exists()).toBe(true);
    const automationItems = wrapper.findAll('.automation-item');

    expect(automationItems.at(2).text()).toContain('Do not Disturb until:');
    expect(automationItems.at(2).text()).toContain('2025-12-31');
    expect(automationItems.at(3).text()).toContain(
      'Do not Disturb indefinitely'
    );
  });
  it('show do not disturb modal when menu item is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    const menuTriggers = wrapper.findAll('.automation-menu-trigger');
    expect(wrapper.findAll('.automation-menu').length).toBe(0);

    await menuTriggers.at(0).trigger('click');
    const menuItem = wrapper.findAll('.automation-menu-item');

    expect(wrapper.vm.showDoNotDisturbModal).toBe(false);

    await menuItem.at(1).trigger('click');
    await nextTick();

    expect(wrapper.vm.showDoNotDisturbModal).toBe(true);
    expect(wrapper.find('[data-testid="do-not-disturb-modal"]').exists()).toBe(
      true
    );
  });
  it('show unmute do not disturb modal when menu item is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    const menuTriggers = wrapper.findAll('.automation-menu-trigger');
    expect(wrapper.findAll('.automation-menu').length).toBe(0);

    await menuTriggers.at(2).trigger('click');
    const menuItem = wrapper.findAll('.automation-menu-item');

    expect(wrapper.vm.showUnmuteDoNotDisturbModal).toBe(false);

    await menuItem.at(1).trigger('click');
    await nextTick();

    expect(wrapper.vm.showUnmuteDoNotDisturbModal).toBe(true);
    expect(
      wrapper.find('[data-testid="unmute-do-not-disturb-modal"]').exists()
    ).toBe(true);
  });
  it('show remove from campaign modal when menu item is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    const menuTriggers = wrapper.findAll('.automation-menu-trigger');
    expect(wrapper.findAll('.automation-menu').length).toBe(0);

    await menuTriggers.at(0).trigger('click');
    const menuItem = wrapper.findAll('.automation-menu-item');

    expect(wrapper.vm.showRemoveFromCampaignConfirmationModal).toBe(false);

    await menuItem.at(2).trigger('click');
    await nextTick();

    expect(wrapper.vm.showRemoveFromCampaignConfirmationModal).toBe(true);
    expect(
      wrapper
        .find('[data-testid="remove-from-campaign-confirmation-modal"]')
        .exists()
    ).toBe(true);
  });
  it('do not show note icon, when note is empty', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    const note = wrapper.findAll('.note-icon');
    expect(note.length).toBe(0);
  });
  it('show note icon when note exists', async () => {
    mockCampaigns[0].dnd_note = 'DND mode is set';
    mockCampaigns[1].dnd_note = '';

    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);

    await flushPromises();
    await nextTick();

    const note = wrapper.findAll('.note-icon');
    expect(note.length).toBe(1);

    const tooltip = note.at(0).find('xpl-tooltip');
    expect(tooltip.exists()).toBe(true);
  });

  it('campaign.id is defined when Do Not Disturb modal is open', async () => {
    setupIntegrationsAuthAxiosGet({
      [`contacts/${contactUuid}/campaigns`]: { campaigns: mockCampaigns },
    });
    wrapper = createWrapper(mount);
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.activeAutomation).toBeNull();

    const menuTriggers = wrapper.findAll('.automation-menu-trigger');
    await menuTriggers.at(0).trigger('click');
    expect(wrapper.vm.activeAutomation).toBeDefined();
    expect(wrapper.vm.activeAutomation.id).toBe(mockCampaigns[0].id);

    const menuItems = wrapper.findAll('.automation-menu-item');
    await menuItems.at(1).trigger('click');
    await nextTick();

    expect(wrapper.vm.showDoNotDisturbModal).toBe(true);
    expect(wrapper.find('[data-testid="do-not-disturb-modal"]').exists()).toBe(
      true
    );

    const doNotDisturbModal = wrapper.findComponent(DoNotDisturbModal);
    expect(doNotDisturbModal.exists()).toBe(true);
    expect(doNotDisturbModal.props('campaign')).toBeDefined();
    expect(doNotDisturbModal.props('campaign').id).toBeDefined();
    expect(doNotDisturbModal.props('campaign').id).toBe(mockCampaigns[0].id);
  });
});
