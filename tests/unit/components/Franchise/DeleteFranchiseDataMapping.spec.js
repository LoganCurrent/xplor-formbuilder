import { mount } from '@vue/test-utils';
import DeleteFranchiseDataMapping from '@/components/Settings/DeleteFranchiseDataMapping.vue';
import FranchiseDataMappingTable from '@/components/Settings/FranchiseDataMappingTable.vue';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Blocking usage UI is teleported to document.body via ApolloSlideOut. */
const queryUsageSidebar = (selector) => document.body.querySelector(selector);
describe('FranchiseDataMappingTable', () => {
  let wrapper;
  beforeEach(() => {
    wrapper = mount(FranchiseDataMappingTable, {
      ...createDefaultMocks(),
      stubs: {
        'router-link': true,
        DeleteFranchiseDataMapping: true,
      },
      propsData: {
        associationName: 'Test association',
        type: 'memberships',
        associationId: 5,
      },
    });
  });
  afterEach(() => {
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
    wrapper?.unmount();
  });
  it('renders delete and edit buttons in table, and open delete modal when delete button is clicked.', async () => {
    await wrapper.setData({
      tableData: [
        {
          id: '1',
          name: 'Test Mapping',
          required: 'false',
        },
      ],
    });
    await nextTick();

    const modal = wrapper.find('[data-testid="delete-franchise-data-mapping"]');
    expect(modal.exists()).toBe(false);

    const deleteButton = wrapper.find('#delete-button');
    expect(deleteButton.exists()).toBe(true);

    const editButton = wrapper.find('#edit-button');
    expect(editButton.exists()).toBe(true);

    await deleteButton.trigger('click');
    await nextTick();
    const updatedModal = wrapper.find(
      '[data-testid="delete-franchise-data-mapping"]'
    );
    expect(updatedModal.exists()).toBe(true);
  });
  it('renders DeleteFranchiseDataMapping when deleteDataMapping is true', async () => {
    await wrapper.setData({
      deleteDataMapping: true,
      deleteAssociationName: 'Test Association',
    });
    const deleteComponent = wrapper.findComponent(DeleteFranchiseDataMapping);
    expect(deleteComponent.exists()).toBe(true);
    expect(deleteComponent.props('associationName')).toBe('Test Association');
  });
  it('hides DeleteFranchiseDataMapping when deleteDataMapping is false', async () => {
    await wrapper.setData({ deleteDataMapping: false });
    const deleteComponent = wrapper.find(
      '[data-testid="delete-franchise-data-mapping"]'
    );
    expect(deleteComponent.exists()).toBe(false);
  });
  it('resets state when "delete_association_modal.close" event is triggered', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    EventBus.$emit('delete_association_modal.close');
    expect(emitSpy).toHaveBeenCalledWith('delete_association_modal.close');
    await nextTick();
    expect(wrapper.vm.deleteDataMapping).toBe(false);
    expect(wrapper.vm.deleteAssociationName).toBe(null);
  });
});
describe('DeleteFranchiseDataMapping.vue', () => {
  let wrapper;
  let windowOpenSpy;
  beforeEach(async () => {
    windowOpenSpy = jest.spyOn(window, 'open').mockImplementation(() => ({}));
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/campaigns': {
        campaigns: [],
        segments: [],
        landing_pages: [],
        forms: [],
        waivers: [],
      },
    });
    setupIntegrationsAuthAxiosDelete({
      'accounts/franchise/data-point/123': { message: 'Deleted' },
    });
    wrapper = mount(DeleteFranchiseDataMapping, {
      propsData: {
        associationName: 'Franchise Name',
        loading: false,
        associationId: '123',
        type: 'testType',
      },
      ...createDefaultMocks(),
      stubs: {
        'router-link': true,
      },
    });
    await flushPromises();
    await nextTick();
  });
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    windowOpenSpy.mockRestore();
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
    wrapper.unmount();
  });
  it('renders blocking header and campaign section when campaigns use mapping', async () => {
    await wrapper.setData({
      campaignUsage: [{ uuid: 'c1', name: 'Test' }],
      segmentUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    const modalTitle = queryUsageSidebar('.modal-header-title');
    expect(modalTitle).toBeTruthy();
    expect(modalTitle.textContent).toContain('This Mapping is in Use');
    expect(queryUsageSidebar('#campaign-section-title').textContent).toContain(
      'This Mapping is Used in Your Campaigns'
    );
  });
  it('renders blocking modal when only segments use mapping', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [{ uuid: 's1', name: 'Segment A' }],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    expect(queryUsageSidebar('#modal-header-title').textContent).toContain(
      'This Mapping is in Use'
    );
    expect(queryUsageSidebar('#segment-section-title').textContent).toContain(
      'This Mapping is Used in Your Segments'
    );
    const segmentList = queryUsageSidebar('#segments-list');
    expect(segmentList.querySelectorAll('li').length).toBe(1);
    expect(segmentList.textContent).toContain('Segment A');
    expect(wrapper.find('#delete-button').exists()).toBe(false);
  });
  it('renders both campaign and segment sections when both use mapping', async () => {
    await wrapper.setData({
      campaignUsage: [{ uuid: 'c1', name: 'C1' }],
      segmentUsage: [{ uuid: 's1', name: 'S1' }],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    expect(queryUsageSidebar('#campaign-section-title')).toBeTruthy();
    expect(queryUsageSidebar('#segment-section-title')).toBeTruthy();
    expect(queryUsageSidebar('#usage-instructions').textContent).toContain(
      'these campaigns and segments'
    );
  });
  it('renders landing pages section when only landing pages use mapping', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [{ uuid: 'lp-1', name: 'Summer Sale LP' }],
      formUsage: [],
      waiverUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    expect(
      queryUsageSidebar('#landing-pages-section-title').textContent
    ).toContain('Landing Pages');
    expect(queryUsageSidebar('#landing-pages-list').textContent).toContain(
      'Summer Sale LP'
    );
  });
  it('renders blocking sections when forms and waivers use mapping', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [],
      formUsage: [{ uuid: 'f-1', name: 'Lead Form' }],
      waiverUsage: [{ uuid: 'w-1', name: 'Studio Waiver' }],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    expect(wrapper.vm.hasBlockingUsage).toBe(true);
    expect(queryUsageSidebar('#forms-section-title').textContent).toContain(
      'Forms'
    );
    expect(queryUsageSidebar('#waivers-section-title').textContent).toContain(
      'Waivers'
    );
    expect(queryUsageSidebar('#usage-instructions').textContent).toContain(
      'these forms and waivers'
    );
  });
  it('renders the modal with the correct title when no usage', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [],
      formUsage: [],
      waiverUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    expect(wrapper.vm.hasBlockingUsage).toBe(false);
    const modalTitle = wrapper.find('#modal-header-title');
    expect(modalTitle.exists()).toBe(true);
    expect(modalTitle.text()).toContain('Permanently Delete');
  });
  it('displays the correct association name in the confirmation text when no usage', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [],
      formUsage: [],
      waiverUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    const confirmationText = wrapper.find('#delete-confirmation-text');
    expect(confirmationText.text()).toContain('Franchise Name');
  });
  it('displays the campaigns list with correct items', async () => {
    await wrapper.setData({
      campaignUsage: [
        { uuid: 'u1', name: 'Campaign 1' },
        { uuid: 'u2', name: 'Campaign 2' },
      ],
      segmentUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
    });
    await nextTick();
    const campaignList = queryUsageSidebar('#campaigns-list');
    expect(campaignList).toBeTruthy();
    expect(campaignList.textContent).toContain('Campaign 1');
    expect(campaignList.textContent).toContain('Campaign 2');
  });
  it('opens campaign in a new tab and closes modal when openCampaign is called', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    await wrapper.vm.openCampaign({
      uuid: 'camp-uuid-99',
      name: 'My Campaign',
    });
    expect(wrapper.vm.$router.resolve).toHaveBeenCalledWith({
      path: '/campaigns/camp-uuid-99',
    });
    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining('/campaigns/camp-uuid-99'),
      '_blank',
      'noopener,noreferrer'
    );
    expect(emitSpy).toHaveBeenCalledWith('delete_association_modal.close');
  });
  it('does not close the modal when the browser blocks the new tab', async () => {
    windowOpenSpy.mockImplementationOnce(() => null);
    const emitSpy = jest.spyOn(EventBus, '$emit');
    emitSpy.mockClear();
    await wrapper.vm.openCampaign({
      uuid: 'camp-uuid-99',
      name: 'My Campaign',
    });
    expect(windowOpenSpy).toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalledWith('delete_association_modal.close');
  });
  it('opens segment in a new tab and closes modal when openSegment is called', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    await wrapper.vm.openSegment({
      uuid: 'seg-uuid-88',
      name: 'My Segment',
    });
    expect(wrapper.vm.$router.resolve).toHaveBeenCalledWith({
      path: '/contacts/lists/seg-uuid-88',
    });
    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining('/contacts/lists/seg-uuid-88'),
      '_blank',
      'noopener,noreferrer'
    );
    expect(emitSpy).toHaveBeenCalledWith('delete_association_modal.close');
  });
  it('opens landing page in a new tab when openLandingPage is called', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    await wrapper.vm.openLandingPage({
      uuid: 'lp-uuid-77',
      name: 'My LP',
    });
    expect(wrapper.vm.$router.resolve).toHaveBeenCalledWith({
      path: '/apps/landing-pages/lp-uuid-77',
    });
    expect(windowOpenSpy).toHaveBeenCalledWith(
      expect.stringContaining('/apps/landing-pages/lp-uuid-77'),
      '_blank',
      'noopener,noreferrer'
    );
    expect(emitSpy).toHaveBeenCalledWith('delete_association_modal.close');
  });
  it('calls deleteAssociation and handles success', async () => {
    await wrapper.setData({
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [],
      formUsage: [],
      waiverUsage: [],
      loading: false,
      hasUsageDataLoaded: true,
      understandMessageChecked: true,
    });
    await nextTick();
    await nextTick();

    const deleteButton = wrapper.find('#delete-button');

    expect(deleteButton.exists()).toBe(true);
    await deleteButton.trigger('click');

    expect(authAxios.delete).toHaveBeenCalledWith(
      'accounts/franchise/data-point/123',
      { params: { type: 'testType' } }
    );
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Franchise Name has been successfully deleted',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('deleted_franchise_mapping');
  });
});
