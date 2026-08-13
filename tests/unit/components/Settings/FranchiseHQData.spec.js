import authAxios from '@/api/AuthAxios';
import FranchiseDataMappingTable from '@/components/Settings/FranchiseDataMappingTable.vue';
import FranchiseHQData from '@/components/Settings/FranchiseHQData.vue';
import FranchiseMappingAssociation from '@/components/Settings/FranchiseMappingAssociation.vue';
import ApolloConfirmModal from '@/components/lib/ApolloConfirmModal.vue';
import { humanType as humanTypeUtils } from '@/utils/filters.js';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('FranchiseHQData', () => {
  let wrapper;
  let globalModalsWrapper;
  let mocksOpts;

  const createWrapper = (dataOverrides = {}) => {
    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$route.query = { name: 'franchise mapping point' };
    return mount(FranchiseHQData, {
      propsData: {
        type: 'credits',
      },
      ...mocksOpts,
      stubs: ['router-view'],
      components: {
        FranchiseMappingAssociation,
        FranchiseDataMappingTable,
      },
      data() {
        return {
          association_selected: { id: 1, name: 'test' },
          is_editing: true,
          name: '',
          available_mapping_types: [
            { __id: 1, type: 'free_credits' },
            { __id: 2, type: 'credits' },
            { __id: 3, type: 'memberships' },
          ],
          mapping_names: ['franchise_mapping_1', 'franchise_mapping_2'],
          rowData: { id: 123 },
          ...dataOverrides,
        };
      },
    });
  };

  beforeEach(async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        parent_data: [
          { name: 'franchise_mapping_1' },
          { name: 'franchise_mapping_2' },
        ],
      },
      'accounts/franchise/child-data': { child_data: [] },
    });

    const globalModalsEl = document.createElement('div');
    globalModalsEl.id = 'apollo-globals';
    document.body.appendChild(globalModalsEl);
    globalModalsWrapper = mount(ApolloConfirmModal, {
      attachTo: globalModalsEl,
    });
    wrapper = createWrapper();
    await flushPromises();
    wrapper.vm.mapping_names = ['franchise_mapping_1', 'franchise_mapping_2'];
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    globalModalsWrapper.unmount();
    const el = document.getElementById('apollo-globals');
    if (el) el.remove();
  });

  it('should disable the save button when the input is invalid', async () => {
    const input = wrapper.find('[data-test="edit_name"]');
    const button = wrapper.find('[data-test="save_button"]');

    await input.setValue('franchise_mapping_2');
    await nextTick();

    expect(button.element.disabled).toBe(true);
  });

  it('should enable the save button when the input is valid', async () => {
    const input = wrapper.find('[data-test="edit_name"]');
    const button = wrapper.find('[data-test="save_button"]');

    await input.setValue('franchise_mapping_3');
    await nextTick();

    expect(button.element.disabled).toBe(false);
  });

  it('should enable save button when data_changed is true', async () => {
    await wrapper.setData({ data_changed: true, is_editing: false });

    const button = wrapper.find('[data-test="save_button"]');
    expect(button.element.disabled).toBe(false);
  });

  it('should disable save button when association did not change and input was not updated', async () => {
    await wrapper.setData({ data_changed: false, is_editing: false });

    const button = wrapper.find('[data-test="save_button"]');
    expect(button.element.disabled).toBe(true);
  });

  it('should call saveEquivalents when data_changed is true', async () => {
    await wrapper.setData({ data_changed: true });

    const childComponent = wrapper.findComponent({
      ref: 'franchiseMappingAssociation',
    });

    expect(childComponent.exists()).toBe(true);

    const saveEquivalentsSpy = jest.spyOn(childComponent.vm, 'saveEquivalents');

    await wrapper.vm.saveAssociationName();
    await nextTick();

    expect(saveEquivalentsSpy).toHaveBeenCalled();
    expect(wrapper.vm.data_changed).toBe(false);
  });

  it('should call saveEquivalents and handle the response correctly', async () => {
    wrapper.setData({ data_changed: true });

    const childComponent = wrapper.findComponent({
      ref: 'franchiseMappingAssociation',
    });

    const childComponentSpy = jest.spyOn(childComponent.vm, 'saveEquivalents');

    childComponentSpy.mockResolvedValue({ message: 'Saved' });

    childComponentSpy.mockImplementation(async () => {
      return { message: 'Saved' };
    });

    jest.mock('@/api', () => ({
      saveFranchiseAccountChildDataAssociationEquivalents: jest
        .fn()
        .mockResolvedValue({ message: 'Saved' }),
    }));

    await wrapper.vm.saveAssociationName();
    await nextTick();

    expect(childComponent.vm.saveEquivalents).toHaveBeenCalled();

    const response = await childComponent.vm.saveEquivalents();

    expect(response.message).toBe('Saved');
    expect(wrapper.vm.data_changed).toBe(false);
  });

  it('input value should be filled on first click with association name', async () => {
    await wrapper.setData({ is_editing: false });
    await wrapper.vm.toggleEditValue();

    expect(wrapper.vm.is_editing).toBe(true);
    expect(wrapper.vm.name).toBe(wrapper.vm.association_selected.name);
  });

  it('should show the free credits tab in the sidebar', async () => {
    wrapper.setData({
      activeType: 'free_credits',
      available_mapping_types: ['free_credits', 'credits', 'memberships'],
      association_selected: { id: 1, name: 'test' },
    });
    await nextTick();
    const sidebar = wrapper.find('.sidebar');
    expect(sidebar.exists()).toBe(true);

    const sidebarItems = wrapper.findAll('.sidebar-item');
    expect(sidebarItems.length).toBeGreaterThan(0);

    let freeCreditsTab;
    for (let i = 0; i < sidebarItems.length; i++) {
      if (sidebarItems.at(i).text().toLowerCase().includes('free')) {
        freeCreditsTab = sidebarItems.at(i);
        break;
      }
    }
    expect(freeCreditsTab).toBeTruthy();
  });

  it('should not show the warning message for free credits when selectedAssociationExists is false', async () => {
    wrapper = createWrapper({
      association_selected: { id: null, name: '' },
    });
    wrapper.setData({
      activeType: 'free_credits',
    });

    await nextTick();

    const warningMessage = wrapper.find('.mapping-data-type-back-link');
    expect(warningMessage.exists()).toBe(false);
  });

  it('should show the warning message for free credits when selectedAssociationExists is true and feature flag is enabled', async () => {
    wrapper.setData({
      activeType: 'free_credits',
      association_selected: { id: 1, name: 'test' },
    });

    const childComponent = wrapper.findComponent({
      ref: 'franchiseMappingAssociation',
    });
    expect(childComponent.exists()).toBe(true);
    await nextTick();
    expect(wrapper.find('[data-test-fc-warning]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-fc-warning]').text().trim().replace(/\s+/g, ' ')
    ).toContain(
      'Only credits that are $0 and do not have associated penalties can be mapped in this section !'
    );
  });

  it('should not show the warning message for non-free credits', async () => {
    wrapper.setData({
      activeType: 'credits',
      association_selected: { id: 1, name: 'test' },
    });

    await nextTick();
    const warningMessages = wrapper.findAll('.mapping-data-type-back-link');
    const filteredMessages = warningMessages.filter((w) =>
      w
        .text()
        .includes(
          'Only credits that are $0 and do not have associated penalties can be mapped in this section !'
        )
    );

    expect(filteredMessages.length).toBe(0);
  });

  it('should call getFranchiseAccountChildData only once after edit button click', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        parent_data: [{ id: 5555, name: 'Test Update', required: 'false' }],
      },
      'accounts/franchise/child-data': {
        parent_data: {
          hq_mapping_point_label: 'Test Update',
        },
      },
    });

    wrapper = createWrapper({
      activeType: 'credits',
      association_selected: { id: null, name: '' },
    });
    await flushPromises();
    await nextTick();

    const franchiseDataMappingTable = wrapper.findComponent(
      FranchiseDataMappingTable
    );
    expect(franchiseDataMappingTable.exists()).toBe(true);

    const editButton = franchiseDataMappingTable.find(
      '[data-test="edit-button"]'
    );
    expect(editButton.exists()).toBe(true);

    authAxios.get.mockClear();

    await editButton.trigger('click');
    // Router navigation does not update props in unit tests; simulate the parent route update.
    await wrapper.setProps({ associationSelectedId: 5555 });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/franchise/child-data',
      expect.objectContaining({
        params: expect.objectContaining({
          type: 'credits',
          type_id: 5555,
        }),
      })
    );
    expect(authAxios.get).toHaveBeenCalledTimes(1);
  });

  it('should navigate to mapping association component when mapping id is provided', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/child-data': {
        parent_data: {
          hq_mapping_point_id: 3,
          hq_mapping_point_label: 'BT test 1',
          locations: [
            {
              account_id: 3495,
              account_name: 'Xplor Growth-East Hampton',
              selected_values: [],
              available_values: [
                {
                  parent_id: 3,
                  parent_account_id: 3494,
                  parent_category_type: 'credits',
                  parent_category_name: 'BT test 1',
                  parent_category_id: 3,
                  child_account_id: 3495,
                  child_category_type: 'credits',
                  child_category_name: 'New York Credit - Free Class',
                  child_category_id: 14704,
                },
              ],
            },
          ],
        },
      },
      'accounts/franchise/data-types': (url, config) => {
        const type = config?.params?.type;
        return type === 'credits'
          ? {
              parent_data: [
                {
                  id: '5555',
                  name: 'Test Update',
                  required: 'false',
                },
              ],
            }
          : {
              types: [
                'credits',
                'memberships',
                'class_session_types',
                'free_credits',
                'tags',
                'segments',
              ],
            };
      },
    });

    wrapper = createWrapper({
      activeType: 'credits',
      association_selected: { id: null, name: '' },
    });

    await flushPromises();

    // by default, this should show us the `Credits Mapping` section
    const creditsMapping = wrapper.find('[data-test-mapping-table]');
    expect(creditsMapping.exists()).toBe(true);

    // now when we click edit on a credit mapping entry, it actually updates a route param,
    // causing it's own prop: associationSelectedId to be set, so we have to manually pass the prop,
    // the behavior otherwise be seen when we are in a router context.
    await wrapper.setProps({
      type: 'credits',
      activeType: 'credits',
      associationSelectedId: 123,
    });

    // this should retrieve the mapping associations for the association id we passed: 123
    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/franchise/child-data',
      {
        params: { type: 'credits', type_id: 123 },
      }
    );

    // we should now see the Credit Associations table
    const associationsTable = wrapper.find('[data-test-association-table]');
    expect(associationsTable.exists()).toBe(true);
  });

  it('clears search input when activeType changes', async () => {
    const input = wrapper.find('xpl-input.search');

    expect(input.element.value).toBe('');

    await wrapper.setData({ query: 'search value' });
    expect(input.element.value).toBe('search value');

    await wrapper.setData({ activeType: 'type1' });
    expect(wrapper.vm.query).toBe('');
    expect(input.element.value).toBe('');
  });

  it('clears search input when selectedAssociationExists changes', async () => {
    wrapper = createWrapper({
      association_selected: { id: null, name: '' },
    });
    const input = wrapper.find('xpl-input.search');

    expect(input.element.value).toBe('');

    await wrapper.setData({ query: 'search value' });
    expect(input.element.value).toBe('search value');

    await wrapper.setData({
      association_selected: { id: 1, name: 'test' },
    });
    expect(wrapper.vm.query).toBe('');
    expect(input.element.value).toBe('');
  });

  it('test humanType function', async () => {
    expect(humanTypeUtils('class_session_types')).toBe('Class Session Types');
    expect(humanTypeUtils('free_credit')).toBe('Free Credit');
    expect(humanTypeUtils('credits')).toBe('Credits');
  });

  it('show confirmation modal when data is changed', async () => {
    await wrapper.setData({
      available_mapping_types: [
        'credits',
        'memberships',
        'class_session_types',
      ],
    });
    const input = wrapper.find('[data-test="edit_name"]');

    await input.setValue('franchise_mapping_3');
    const toggleItemSpy = jest.spyOn(wrapper.vm, 'toggleItem');
    const confirmUnsavedChangesSpy = jest.spyOn(
      wrapper.vm,
      'confirmUnsavedChanges'
    );

    await nextTick();

    const firstItem = wrapper.findAll('.sidebar-item').at(1);
    await firstItem.trigger('click');

    expect(toggleItemSpy).toHaveBeenCalledWith('memberships');
    expect(confirmUnsavedChangesSpy).toHaveBeenCalled();

    await nextTick();

    expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
      'Are you sure you want to leave?',
      'Unsaved changes',
      expect.objectContaining({
        confirmButtonText: 'Leave',
        cancelButtonText: 'Stay',
      })
    );
  });

  it('test confirmation modal - calls changeTab on confirm (Leave)', async () => {
    const confirmMock = jest.spyOn(wrapper.vm, 'confirmUnsavedChanges');

    const changeTabSpy = jest.spyOn(wrapper.vm, 'changeTab');

    //STAY
    confirmMock.mockImplementation(() => Promise.reject());
    await wrapper.vm.toggleItem('someType');
    expect(changeTabSpy).not.toHaveBeenCalled();

    // LEAVE
    confirmMock.mockImplementation(() => Promise.resolve());
    await wrapper.vm.toggleItem('someType');
    expect(changeTabSpy).toHaveBeenCalledWith('someType');
  });

  it('should show segment callout and hide add association button when segments are active', async () => {
    wrapper = createWrapper({
      activeType: 'segments',
      association_selected: { id: null, name: '' },
      available_mapping_types: [
        { __id: 1, type: 'free_credits' },
        { __id: 2, type: 'credits' },
        { __id: 3, type: 'memberships' },
        { __id: 4, type: 'segments' },
      ],
    });
    await nextTick();

    const segmentCallout = wrapper.find('xpl-badge');
    expect(segmentCallout.exists()).toBe(true);

    expect(segmentCallout.text().replace(/\s+/g, ' ').trim()).toContain(
      'To populate this page with an item for mapping, create the segment first.'
    );

    const addAssociationButton = wrapper.find('.xpl-button--secondary');
    expect(addAssociationButton.exists()).toBe(false);
  });

  it('should hide segment callout and show add association button when non-segment types are active', async () => {
    await wrapper.setData({
      activeType: 'credits',
      association_selected: { id: null, name: '' },
    });

    await nextTick();

    const segmentCallout = wrapper.find('xpl-badge[variant="warning"]');
    expect(segmentCallout.exists()).toBe(false);

    const addAssociationButton = wrapper.find('xpl-button');
    expect(addAssociationButton.exists()).toBe(true);
    expect(addAssociationButton.text()).toContain('Add Credit Association');
  });

  it('updates franchise mappings via authAxios when name changes', async () => {
    setupIntegrationsAuthAxiosPut({
      'accounts/franchise/update': { message: 'Updated mapping name' },
    });

    await wrapper.setProps({ associationSelectedId: 1 });
    await wrapper.setData({
      is_editing: true,
      name: 'franchise_mapping_3',
      data_changed: false,
      association_selected: { id: 1, name: 'test' },
    });

    await wrapper.vm.saveAssociationName();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('accounts/franchise/update', {
      franchise_name: 'franchise_mapping_3',
      type_id: 1,
      type: 'credits',
    });
  });
});
