import { shallowMount } from '@vue/test-utils';
import NumberOfVisitsMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/NumberOfVisitsMT.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

// Mock the EventBus
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
}));

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('NumberOfVisitsMT.vue', () => {
  let wrapper;
  let mocksOpts;

  function getMountOptions(overrides = {}) {
    return {
      propsData: {
        condition: { uuid: '123', name: 'Test', unique: true },
        cancelProps: { onClick: jest.fn() },
      },
      stubs: {
        TimeFrameField: true,
        MultiSelectField: true,
        BooleanField: true,
        SelectionField: true,
        CountField: true,
        SidebarFooter: true,
      },
      ...mocksOpts,
      ...overrides,
    };
  }

  const mockClassTimes = {
    0: { name: '2025-03-13T14:00:00Z', id: 1 },
    1: { name: '2025-03-13T11:00:00Z', id: 2 },
    2: { name: '2025-03-13T10:00:00Z', id: 3 },
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      getters: { currentTimezone: 'UTC' },
      featureFlags: {
        mtClassTime12HourFormat: true,
        newCustomAutomationSegment: false,
      },
    });
    mockStore = mocksOpts.mocks.$store;

    setupIntegrationsAuthAxiosGet(
      {
        'accounts/marianatek/class-times': {
          class_times: mockClassTimes,
        },
      },
      { mergeDefaults: true }
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('sorts class times correctly', async () => {
    // Mount the component
    wrapper = shallowMount(NumberOfVisitsMT, getMountOptions());

    // Wait for API calls to resolve
    await nextTick();

    // Check if the class times were fetched and sorted
    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/marianatek/class-times'
    );
    expect(wrapper.vm.classTimes[0].name).toBe('2025-03-13T10:00:00Z');
  });

  it('passes the formatMTClassTime function to MultiSelectField', async () => {
    wrapper = shallowMount(NumberOfVisitsMT, getMountOptions());

    await nextTick();

    // Toggle selectionVisit to false to show the MultiSelectField
    wrapper.setData({ selectionVisit: false });
    await nextTick();

    // Find the MultiSelectField for class times
    const multiSelectField = wrapper
      .findAllComponents({ name: 'MultiSelectField' })
      .filter((w) => w.props('title') === 'Which Class Time(s)?')
      .at(0);

    // Verify the labelFormat prop is the formatMTClassTime function
    expect(multiSelectField.exists()).toBe(true);
    expect(multiSelectField.props('labelFormat')).toBe(
      wrapper.vm.formatMTClassTime
    );
  });

  it('formats class times correctly', async () => {
    // Create a mock class time object
    const mockClassTime = { name: '2025-03-13T14:00:00Z', id: 1 };

    wrapper = shallowMount(NumberOfVisitsMT, getMountOptions());

    await nextTick();

    // Test the formatting function directly
    const formattedTime = wrapper.vm.formatMTClassTime(mockClassTime.name);

    // Verify the time is correctly formatted (based on the expected implementation)
    expect(formattedTime).toContain('2:00 PM');
  });

  it('should not sort class times if 12-hour format is not enabled', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.mtClassTime12HourFormat = false;

    wrapper = shallowMount(NumberOfVisitsMT, getMountOptions());

    await nextTick();

    expect(wrapper.vm.classTimes).toEqual(mockClassTimes);
  });

  it('should not format class times if 12-hour format is not enabled', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.mtClassTime12HourFormat = false;

    wrapper = shallowMount(NumberOfVisitsMT, getMountOptions());

    await nextTick();

    const mockClassTime = { name: '2025-03-13T14:00:00Z', id: 1 };

    const formattedTime = wrapper.vm.formatMTClassTime(mockClassTime.name);
    expect(formattedTime).toBe(mockClassTime.name);
  });
});
