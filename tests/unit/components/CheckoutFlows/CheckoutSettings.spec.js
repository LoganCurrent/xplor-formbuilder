import { shallowMount } from '@vue/test-utils';
import CheckoutSettings from '@/components/CheckoutFlows/CheckoutSettings.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('CheckoutSettings.vue', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  it('renders correctly', () => {
    const mocksOpts = createDefaultMocks({ getters: { isHQ: false } });
    const wrapper = shallowMount(CheckoutSettings, {
      ...mocksOpts,
      propsData: {},
    });
    expect(wrapper.exists()).toBe(true);
    expect(
      wrapper.findComponent({ name: 'CheckoutSettingsChild' }).exists()
    ).toBe(true);
    expect(wrapper.findComponent({ name: 'CheckoutSettingsHQ' }).exists()).toBe(
      false
    );
  });
});
