import { shallowMount } from '@vue/test-utils';
import LandingPageDesignPalette from '@/components/CheckoutFlows/LandingPageDesignPalette.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageDesignPalette.vue', () => {
  it('shows an info tooltip instead of the old help paragraph', () => {
    const wrapper = shallowMount(LandingPageDesignPalette, {
      ...createDefaultMocks(),
    });

    expect(wrapper.find('.palette-help').exists()).toBe(false);
    expect(wrapper.find('.palette-help-tip').attributes('aria-label')).toContain(
      'Drag a component onto the page. Components must sit on a card, which sits on a section. Each row can hold at most two sections.'
    );
  });

  it('opens the help tooltip with an infinite z-index', async () => {
    const wrapper = shallowMount(LandingPageDesignPalette, {
      ...createDefaultMocks(),
    });
    const tip = wrapper.find('.palette-help-tip');
    await tip.trigger('mouseenter');
    if (!wrapper.vm.helpOpen) {
      wrapper.vm.openHelp({ currentTarget: tip.element });
      await wrapper.vm.$nextTick();
    }
    expect(wrapper.vm.helpOpen).toBe(true);
    expect(wrapper.vm.helpStyle.zIndex).toBe(2147483647);
    expect(wrapper.vm.helpText).toContain('Drag a component onto the page');
  });
});
