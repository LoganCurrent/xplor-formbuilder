import { shallowMount } from '@vue/test-utils';
import LandingPageSpacingFields from '@/components/CheckoutFlows/LandingPageSpacingFields.vue';
import {
  createCustomBlock,
  CUSTOM_BUTTON,
  CUSTOM_HEADING,
  SYSTEM_CHECKOUT,
} from '@/utils/landingPageLayout';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageSpacingFields.vue', () => {
  it('emits numeric spacing updates', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: heading },
      ...createDefaultMocks(),
    });

    wrapper.vm.set('marginBottom', '24');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ marginBottom: 24 });
  });

  it('shows padding controls only for buttons and Buy now', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const headingWrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: heading },
      ...createDefaultMocks(),
    });
    expect(headingWrapper.vm.groups.map((group) => group.prefix)).toEqual([
      'margin',
    ]);

    const button = createCustomBlock(CUSTOM_BUTTON);
    const buttonWrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: button },
      ...createDefaultMocks(),
    });
    expect(buttonWrapper.vm.groups.map((group) => group.label)).toEqual([
      'Margin (px)',
      'Padding (px)',
    ]);

    const checkoutWrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: { id: 'sys-checkout', type: SYSTEM_CHECKOUT } },
      ...createDefaultMocks(),
    });
    expect(checkoutWrapper.vm.groups.map((group) => group.label)).toEqual([
      'Margin (px)',
      'Button padding (px)',
    ]);
  });
});
