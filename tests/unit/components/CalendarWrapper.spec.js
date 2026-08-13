import { shallowMount } from '@vue/test-utils';
import CalendarWrapper from '@/components/Calendar/CalendarWrapper.vue';
import { createDefaultMocks } from 'tests/test-helpers';

let featureFlagValues = {
  useBridgeHub: false,
};

jest.mock(
  '@/store',
  () => ({
    getters: {
      get featureFlags() {
        return featureFlagValues;
      },
    },
  }),
  { virtual: true }
);

describe('CalendarWrapper.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    featureFlagValues.useBridgeHub = false;
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('renders Calendar component', () => {
    const wrapper = shallowMount(CalendarWrapper, { ...mocksOpts });
    expect(wrapper.find('[data-testid="calendar"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="marketing-calendar-shell"]').exists()).toBe(
      false
    );
  });

  it('renders MarketingCalendarShell when useBridgeHub is on', () => {
    featureFlagValues.useBridgeHub = true;
    const wrapper = shallowMount(CalendarWrapper, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          MarketingCalendarShell: {
            template: '<div data-testid="marketing-calendar-shell"><slot /></div>',
          },
        },
      },
    });
    expect(wrapper.find('[data-testid="marketing-calendar-shell"]').exists()).toBe(
      true
    );
  });
});
