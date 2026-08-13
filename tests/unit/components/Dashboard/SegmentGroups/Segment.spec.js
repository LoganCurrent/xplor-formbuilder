import authAxios from '@/api/AuthAxios';
import Segment from '@/components/Dashboard/SegmentGroups/Segment.vue';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Segment.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockSegment = {
    uuid: 'segment1',
    id: 's1',
    name: 'Segment 1',
    contact_count: 10,
    updated_at: {
      date: '2023-06-15 10:30:00',
    },
    contacts: [
      { id: 'c1', name: 'Contact 1' },
      { id: 'c2', name: 'Contact 2' },
    ],
  };

  const mockSegmentWithNoContacts = {
    ...mockSegment,
    contacts: [],
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.delete).mockImplementation((url) => {
      if (url.startsWith('/contacts/lists/unlink-list-group/')) {
        return Promise.resolve(
          createAuthAxiosResponse({ message: 'Segment removed successfully' })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.delete: ${url}`));
    });
    jest.mocked(authAxios.get).mockImplementation((url) => {
      if (url.startsWith('/contacts/lists/segment-with-contacts/')) {
        return Promise.resolve(
          createAuthAxiosResponse({
            segment_with_contacts: {
              ...mockSegment,
              contact_count: 12,
            },
          })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  const createWrapper = (propsData) => {
    const stubs = {
      Dropdown: true,
      SegmentCustomer: true,
      'xpl-icon': true,
    };

    wrapper = shallowMount(Segment, {
      ...mocksOpts,
      propsData,
      stubs,
      global: {
        ...mocksOpts.global,
        stubs,
      },
    });
  };

  it('renders segment information correctly', () => {
    createWrapper({ segment: mockSegment });
    expect(wrapper.find('.title').text()).toBe(mockSegment.name);
    expect(wrapper.find('.contacts_number').text()).toBe(
      mockSegment.contact_count.toString()
    );
    expect(wrapper.find('.subtitle').text()).toBe('Customers');
  });

  it('formats date correctly', () => {
    createWrapper({ segment: mockSegment });
    expect(wrapper.vm.formatDate(mockSegment.updated_at.date)).toBe(
      mockSegment.updated_at.date
    );
  });

  it('formats date with user timezone when available', () => {
    const timezone = 'America/New_York';
    mocksOpts.mocks.$store.getters.currentTimezone = timezone;

    createWrapper({ segment: mockSegment });

    const testDate = '2023-06-15 10:30:00';

    expect(wrapper.vm.formatDate(testDate)).toBe(testDate);
  });

  it('returns the segment updated_at date for latestUpdatedDate', () => {
    createWrapper({ segment: mockSegment });
    expect(wrapper.vm.latestUpdatedDate).toBe(mockSegment.updated_at.date);
  });

  it('returns oldest child timestamp for HQ-synced segments', () => {
    const hqSegment = {
      ...mockSegment,
      child_accounts: [
        { id: 1, updated_at: '2023-06-15 14:00:00' },
        { id: 2, updated_at: '2023-06-15 14:00:00' },
        { id: 3, updated_at: '2023-06-15 10:00:00' },
        { id: 4, updated_at: '2023-06-15 14:00:00' },
      ],
    };

    createWrapper({ segment: hqSegment, isHqSyncedSegment: true });

    expect(wrapper.vm.latestUpdatedDate).toBe('2023-06-15 10:00:00');
  });

  it('returns segment timestamp for HQ segments with no children', () => {
    const hqSegmentNoChildren = {
      ...mockSegment,
      child_accounts: [],
    };

    createWrapper({ segment: hqSegmentNoChildren, isHqSyncedSegment: true });

    expect(wrapper.vm.latestUpdatedDate).toBe(mockSegment.updated_at.date);
  });

  it('returns oldest timestamp considering HQ segment and children', () => {
    const hqSegmentRecentlyEdited = {
      ...mockSegment,
      updated_at: {
        date: '2023-06-15 15:00:00',
      },
      child_accounts: [
        { id: 1, updated_at: '2023-06-15 14:00:00' },
        { id: 2, updated_at: '2023-06-15 09:00:00' },
        { id: 3, updated_at: '2023-06-15 14:00:00' },
      ],
    };

    createWrapper({
      segment: hqSegmentRecentlyEdited,
      isHqSyncedSegment: true,
    });

    expect(wrapper.vm.latestUpdatedDate).toBe('2023-06-15 09:00:00');
  });

  it('shows customer components for each contact', () => {
    createWrapper({ segment: mockSegment });

    const customerComponents = wrapper.findAll('segment-customer-stub');
    expect(customerComponents.length).toBe(2);
  });

  it('shows empty state when no contacts are available', () => {
    createWrapper({ segment: mockSegmentWithNoContacts });

    expect(wrapper.find('.image-wrapper').exists()).toBe(true);
    expect(wrapper.find('h3').text()).toBe(
      'You have no contacts in this segment.'
    );
  });

  it('navigates to segment page when "Go to segment" action is selected', async () => {
    createWrapper({ segment: mockSegment });

    wrapper.vm.handleDropdownAction(
      { value: 'go_to_segment' },
      mockSegment.uuid
    );

    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
      `/contacts/lists/${mockSegment.uuid}`
    );
  });

  it('removes segment from group when "Remove from group" action is selected', async () => {
    createWrapper({ segment: mockSegment });

    wrapper.vm.handleDropdownAction(
      { value: 'remove_group' },
      mockSegment.uuid,
      mockSegment.id
    );

    expect(authAxios.delete).toHaveBeenCalledWith(
      `/contacts/lists/unlink-list-group/${mockSegment.id}`
    );

    await flushPromises();
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Segment removed successfully',
    });
    expect(wrapper.emitted().refetchSegments).toBeTruthy();
  });

  it('refreshes segment via getSegmentsWithContactsById', async () => {
    createWrapper({ segment: mockSegment });

    await wrapper.vm.refreshSegment(mockSegment.uuid);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      `/contacts/lists/segment-with-contacts/${mockSegment.uuid}`
    );
    expect(wrapper.emitted().updateSegment).toBeTruthy();
  });

  it('renders xpl-icon chevron and not Dropdown when isHQ is true', () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    createWrapper({ segment: mockSegment });

    const chevronIcon = wrapper.find('.chevron-icon');
    expect(chevronIcon.exists()).toBe(true);
    expect(wrapper.find('dropdown-stub').exists()).toBe(false);
  });
});
