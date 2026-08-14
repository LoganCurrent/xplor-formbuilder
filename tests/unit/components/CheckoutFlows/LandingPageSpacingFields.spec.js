import { shallowMount } from '@vue/test-utils';
import LandingPageSpacingFields from '@/components/CheckoutFlows/LandingPageSpacingFields.vue';
import { createCustomBlock, CUSTOM_HEADING } from '@/utils/landingPageLayout';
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
});
