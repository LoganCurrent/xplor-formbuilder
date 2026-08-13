import { shallowMount } from '@vue/test-utils';
import FirstVisitMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FirstVisitMT.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

// Mock store - formatMTClassTime and sortClassTimes import store directly
jest.mock('@/store', () => {
  const { createDefaultMocks } = require('tests/test-helpers');
  const { mocks } = createDefaultMocks({
    featureFlags: { mtClassTime12HourFormat: true },
    getters: { currentTimezone: 'America/New_York' },
  });
  return mocks.$store;
});

// Mock the EventBus
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
}));

describe('FirstVisitMT.vue', () => {
  let wrapper;
  let mocksOpts;
  let store;

  const mockClassTimes = {
    0: { name: '2025-03-13T14:00:00Z', id: 1 },
    1: { name: '2025-03-13T11:00:00Z', id: 2 },
    2: { name: '2025-03-13T10:00:00Z', id: 3 },
  };

  const mountOptions = {
    propsData: {
      condition: { uuid: '123', name: 'Test', unique: true },
      cancelProps: { onClick: jest.fn() },
    },
    stubs: {
      TimeFrameField: true,
      MultiSelectField: true,
      BooleanField: true,
      SelectionField: true,
      SidebarFooter: true,
    },
  };

  beforeEach(() => {
    store = require('@/store');
    store.getters.featureFlags.mtClassTime12HourFormat = true;

    setupIntegrationsAuthAxiosGet(
      {
        'accounts/marianatek/class-times': {
          class_times: mockClassTimes,
        },
      },
      { mergeDefaults: true }
    );

    mocksOpts = createDefaultMocks({
      featureFlags: { mtClassTime12HourFormat: true },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
  });

  it('sorts class times correctly', async () => {
    wrapper = shallowMount(FirstVisitMT, {
      ...mountOptions,
      ...mocksOpts,
    });

    // Wait for API calls to resolve
    await nextTick();

    // Check if the class times were fetched and sorted
    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/marianatek/class-times'
    );

    expect(wrapper.vm.classTimes[0].name).toBe('2025-03-13T10:00:00Z');
  });

  it('passes the formatMTClassTime function to MultiSelectField', async () => {
    wrapper = shallowMount(FirstVisitMT, {
      ...mountOptions,
      ...mocksOpts,
    });

    await nextTick();

    // Toggle selectionVisit to false to show the MultiSelectField
    wrapper.setData({ selectionVisit: false });
    await nextTick();

    const multiSelectField = wrapper
      .findAllComponents(MultiSelectField)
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

    wrapper = shallowMount(FirstVisitMT, {
      ...mountOptions,
      ...mocksOpts,
    });

    await nextTick();

    // Test the formatting function directly
    const formattedTime = wrapper.vm.formatMTClassTime(mockClassTime.name);

    // 14:00 UTC = 10:00 AM in America/New_York
    expect(formattedTime).toContain('10:00 AM');
  });

  it('should not sort class times if 12-hour format is not enabled', async () => {
    store.getters.featureFlags.mtClassTime12HourFormat = false;
    mocksOpts.mocks.$store.getters.featureFlags.mtClassTime12HourFormat = false;

    wrapper = shallowMount(FirstVisitMT, {
      ...mountOptions,
      ...mocksOpts,
    });

    await nextTick();

    expect(wrapper.vm.classTimes).toEqual(mockClassTimes);
  });

  it('should not format class times if 12-hour format is not enabled', async () => {
    store.getters.featureFlags.mtClassTime12HourFormat = false;
    mocksOpts.mocks.$store.getters.featureFlags.mtClassTime12HourFormat = false;

    wrapper = shallowMount(FirstVisitMT, {
      ...mountOptions,
      ...mocksOpts,
    });

    await nextTick();

    const mockClassTime = { name: '2025-03-13T14:00:00Z', id: 1 };

    const formattedTime = wrapper.vm.formatMTClassTime(mockClassTime.name);
    expect(formattedTime).toBe(mockClassTime.name);
  });
});
