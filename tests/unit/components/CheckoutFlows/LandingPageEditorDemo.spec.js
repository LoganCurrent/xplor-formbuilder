import { shallowMount } from '@vue/test-utils';
import LandingPageEditorDemo from '@/components/CheckoutFlows/LandingPageEditorDemo.vue';
import CheckoutTemplateEditDesign from '@/components/CheckoutFlows/CheckoutTemplateEditDesign.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageEditorDemo.vue', () => {
  it('opens the design editor in demo mode with fixture checkout data', () => {
    const wrapper = shallowMount(LandingPageEditorDemo, {
      ...createDefaultMocks(),
    });
    const editor = wrapper.findComponent(CheckoutTemplateEditDesign);
    expect(editor.exists()).toBe(true);
    expect(editor.props('demoMode')).toBe(true);
    expect(editor.props('checkoutflow').uuid).toBe('demo-landing-page');
    expect(editor.props('template').id).toBe(1);
  });
});
