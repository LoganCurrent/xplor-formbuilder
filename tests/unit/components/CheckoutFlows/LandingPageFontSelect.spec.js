import { shallowMount } from '@vue/test-utils';
import LandingPageFontSelect from '@/components/CheckoutFlows/LandingPageFontSelect.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageFontSelect.vue', () => {
  it('emits preview when a font option is hovered', () => {
    const wrapper = shallowMount(LandingPageFontSelect, {
      props: { modelValue: 'Avenir' },
      ...createDefaultMocks(),
    });
    const option = document.createElement('div');
    option.closest = (selector) =>
      selector === 'xpl-dropdown-option' ? option : null;
    option.label = 'Roboto';
    option.textContent = 'Roboto';
    option.style = {};
    wrapper.vm.selectEl = {
      contains: () => true,
    };
    wrapper.vm.onPointerPreview({ target: option });
    expect(wrapper.emitted('preview')[0][0]).toBe('Roboto');
    expect(option.style.fontFamily).toContain('Roboto');
  });

  it('clears the preview when the dropdown closes', () => {
    const wrapper = shallowMount(LandingPageFontSelect, {
      props: { modelValue: 'Avenir' },
      ...createDefaultMocks(),
    });
    wrapper.vm.onDropdownStateChange({ detail: false });
    expect(wrapper.emitted('preview')[0][0]).toBeNull();
  });
});
