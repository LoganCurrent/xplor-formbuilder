import { shallowMount } from '@vue/test-utils';
import LandingPageSpacingFields from '@/components/CheckoutFlows/LandingPageSpacingFields.vue';
import {
  createCustomBlock,
  CUSTOM_BUTTON,
  CUSTOM_CARD,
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

  it('edits left and right independently', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: heading },
      ...createDefaultMocks(),
    });

    wrapper.vm.set('marginLeft', '16');
    wrapper.vm.set('marginRight', '8');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ marginLeft: 16 });
    expect(wrapper.emitted('update-props')[1][0]).toEqual({ marginRight: 8 });
  });

  it('nudges spacing up and down with the stepper', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: heading },
      ...createDefaultMocks(),
    });

    wrapper.vm.nudge('marginBottom', 1);
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ marginBottom: 1 });
    wrapper.vm.nudge('marginLeft', -1);
    expect(wrapper.emitted('update-props')[1][0]).toEqual({ marginLeft: 0 });
  });

  it('shows padding controls for cards in the same layout as buttons', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    const wrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: card },
      ...createDefaultMocks(),
    });
    expect(wrapper.vm.groups.map((group) => group.prefix)).toEqual(['padding']);
    expect(wrapper.text()).toContain('X Padding');
    expect(wrapper.text()).toContain('Y Padding');
    expect(wrapper.text()).not.toContain('X Margin');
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
    expect(headingWrapper.text()).toContain('X Margin');
    expect(headingWrapper.text()).toContain('Y Margin');
    expect(headingWrapper.text()).not.toContain('X Padding');

    const button = createCustomBlock(CUSTOM_BUTTON);
    const buttonWrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: button },
      ...createDefaultMocks(),
    });
    expect(buttonWrapper.vm.groups.map((group) => group.label)).toEqual([
      'Margin',
      'Padding',
    ]);
    expect(buttonWrapper.text()).toContain('X Padding');
    expect(buttonWrapper.text()).toContain('Y Padding');

    const checkoutWrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: { id: 'sys-checkout', type: SYSTEM_CHECKOUT } },
      ...createDefaultMocks(),
    });
    expect(checkoutWrapper.vm.groups.map((group) => group.label)).toEqual([
      'Margin',
      'Button padding',
    ]);
    expect(checkoutWrapper.text()).toContain('X Button padding');
    expect(checkoutWrapper.text()).toContain('Y Button padding');
    expect(checkoutWrapper.text()).toContain('X Margin');
    expect(checkoutWrapper.text()).not.toContain('Horizontal');
  });

  it('repeats a spacing nudge while the stepper is held', () => {
    jest.useFakeTimers();
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageSpacingFields, {
      props: { block: heading },
      ...createDefaultMocks(),
    });

    wrapper.vm.startNudge('marginBottom', 1, { preventDefault() {} });
    expect(wrapper.emitted('update-props')).toHaveLength(1);

    jest.advanceTimersByTime(350);
    jest.advanceTimersByTime(150);
    expect(wrapper.emitted('update-props').length).toBeGreaterThan(1);

    window.dispatchEvent(new Event('mouseup'));
    const countAfterRelease = wrapper.emitted('update-props').length;
    jest.advanceTimersByTime(200);
    expect(wrapper.emitted('update-props')).toHaveLength(countAfterRelease);
    jest.useRealTimers();
  });
});
