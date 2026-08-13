import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SegmentGroupSidebar from '@/components/Dashboard/SegmentGroups/SegmentGroupSidebar.vue';
import SidebarHeader from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarHeader.vue';
import AddSegmentGroupForm from '@/components/Dashboard/SegmentGroups/AddSegmentGroupForm.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPatch,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SegmentGroupSidebar.vue', () => {
  let wrapper;
  let mocksOpts;

  const propsData = {
    onClose: jest.fn(),
    onAddComplete: jest.fn(),
  };

  const mockSegmentGroups = [
    {
      id: 1,
      name: 'Group 1',
      metadata: JSON.stringify({ is_key_tag: true }),
    },
    {
      id: 2,
      name: 'Group 2',
      metadata: JSON.stringify({ is_key_tag: false }),
    },
    {
      id: 3,
      name: 'Group 3',
      metadata: JSON.stringify({ is_key_tag: true }),
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'tags?type=list&sort_by=name&sort=ASC': { tags: mockSegmentGroups },
    });
    setupIntegrationsAuthAxiosPatch({
      'tags/update-dashboard-visibility': { message: 'Updated' },
    });

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = () => {
    return mount(SegmentGroupSidebar, {
      propsData,
      stubs: {
        SidebarHeader,
        AddSegmentGroupForm,
      },
      ...mocksOpts,
    });
  };

  it('renders the component correctly', () => {
    wrapper = createWrapper();
    expect(wrapper.exists()).toBe(true);
    expect(
      wrapper.find('[data-testid="segment-group-sidebar-wrapper"]').exists()
    ).toBe(true);
  });

  it('fetches segment groups on mount', async () => {
    wrapper = createWrapper();
    await nextTick();
    expect(authAxios.get).toHaveBeenCalledWith(
      'tags?type=list&sort_by=name&sort=ASC'
    );
  });

  it('toggles segment group selection when checkbox is clicked', async () => {
    wrapper = createWrapper();
    await nextTick();
    await nextTick();

    const initialSelectedGroups = { ...wrapper.vm.selectedGroups };

    wrapper.vm.handleGroupSelect(2);

    expect(wrapper.vm.selectedGroups[2]).toBe(!initialSelectedGroups[2]);
  });

  it('calls updateDashboard when user saves selected groups', async () => {
    wrapper = createWrapper();
    await nextTick();
    await nextTick();

    wrapper.vm.selectedGroups = { 1: true, 2: false, 3: true };
    await wrapper.vm.handleAddSegmentGroup();
    await nextTick();

    expect(authAxios.patch).toHaveBeenCalledWith(
      'tags/update-dashboard-visibility',
      {
        visible_ids: ['1', '3'],
        hidden_ids: ['2'],
      }
    );
    expect(propsData.onAddComplete).toHaveBeenCalled();
  });
});
