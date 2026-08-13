import { shallowMount } from '@vue/test-utils';
import GeneralEvent from '@/components/Contacts/ContactLists/Conditions/GeneralEvent.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

const mockedEventNames = {
  names: ['Event 1', 'Event 2', 'Event 3', 'Custom Event'],
};

const mockedCondition = {
  id: 57,
  uuid: '7302c598-ab99-4091-9090-69850d4dc50f',
  name: 'General Event',
  description: 'Contacts that have or do not have a general event.',
  long_description: 'Contacts that have or do not have a general event.',
  category: 'profile',
  unique: false,
  vendor: 'brandbot',
  created_at: '2019-06-13 12:59:13',
  updated_at: '2019-06-13 12:59:13',
  deleted_at: null,
  real_time: false,
  is_logging_dev_version: false,
  run_dev_version_only: false,
  external_access_group_id: null,
};

describe('GeneralEvent', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks({
      featureFlags: {
        newCustomAutomationSegment: true,
        newCustomAutomationButtonVisibility: true,
      },
    });
    mockStore = mocksOpts.mocks.$store;

    setupIntegrationsAuthAxiosGet({
      'webhooks/event-names': mockedEventNames,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads custom event names from API', async () => {
    wrapper = shallowMount(GeneralEvent, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });

    await wrapper.vm.$nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(wrapper.vm.event_names).toEqual(mockedEventNames.names);
    expect(wrapper.vm.eventNameChoices).toEqual([
      { label: 'Event 1', value: 'Event 1' },
      { label: 'Event 2', value: 'Event 2' },
      { label: 'Event 3', value: 'Event 3' },
      { label: 'Custom Event', value: 'Custom Event' },
    ]);
    expect(authAxios.get).toHaveBeenCalledWith('webhooks/event-names');
  });

  it('enables save button when all required fields are filled', async () => {
    wrapper = shallowMount(GeneralEvent, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });

    await wrapper.setData({
      timeframe: 'absolute',
      comparison: 'before',
      dates: '2023-01-01',
    });

    expect(wrapper.vm.isSaveButtonDisabled).toBe(false);
  });

  it('handles form submission correctly', async () => {
    wrapper = shallowMount(GeneralEvent, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });

    await wrapper.setData({
      have: true,
      timeframe: 'all',
      comparison: null,
      relative_days: 1,
      dates: null,
      selected_event_names: ['Event 1', 'Event 2'],
      cancelled: false,
    });

    await wrapper.vm.commitCondition();

    expect(EventBus.$emit).toHaveBeenCalledWith(
      'conditions_selection.commit',
      expect.objectContaining({
        condition: {
          uuid: mockedCondition.uuid,
          name: mockedCondition.name,
          unique: mockedCondition.unique,
        },
        cancelled: false,
        have: true,
        timeframe: 'all',
        comparison: null,
        relative_days: 1,
        start_date: null,
        end_date: null,
        event_names: ['Event 1', 'Event 2'],
      })
    );
  });

  it('disables save button when required fields are missing for absolute timeframe', async () => {
    wrapper = shallowMount(GeneralEvent, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });

    await wrapper.setData({
      timeframe: 'absolute',
      comparison: null,
      dates: null,
    });

    expect(wrapper.vm.isSaveButtonDisabled).toBe(true);
  });

  it('disables save button when required fields are missing for relative timeframe', async () => {
    wrapper = shallowMount(GeneralEvent, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });

    await wrapper.setData({
      timeframe: 'relative',
      comparison: null,
    });

    expect(wrapper.vm.isSaveButtonDisabled).toBe(true);
  });
});
