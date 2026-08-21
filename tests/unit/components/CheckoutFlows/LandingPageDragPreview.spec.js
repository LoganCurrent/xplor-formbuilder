import { mount, shallowMount } from '@vue/test-utils';
import LandingPageInsertGhost from '@/components/CheckoutFlows/LandingPageInsertGhost.vue';
import LandingPageDragPreview from '@/components/CheckoutFlows/LandingPageDragPreview.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageInsertGhost.vue', () => {
  it('previews a heading from the palette', () => {
    const wrapper = shallowMount(LandingPageInsertGhost, {
      props: { type: 'heading' },
      ...createDefaultMocks(),
    });
    expect(wrapper.find('.insert-ghost').exists()).toBe(true);
    expect(wrapper.find('.insert-line').exists()).toBe(false);
    expect(wrapper.text()).toContain('Heading');
  });

  it('previews the buy now button and help footer together', () => {
    const wrapper = shallowMount(LandingPageInsertGhost, {
      props: {
        type: 'system.checkoutPackage',
        settings: {
          button_text: 'Buy now',
          email: 'help@example.com',
          phone: '555-0100',
        },
      },
      ...createDefaultMocks(),
    });
    expect(wrapper.text()).toContain('Buy now');
    expect(wrapper.text()).toContain('Need help?');
    expect(wrapper.text()).toContain('help@example.com');
    expect(wrapper.text()).toContain('555-0100');
  });

  it('stretches a button preview to fill the insert box', () => {
    const wrapper = shallowMount(LandingPageInsertGhost, {
      props: { type: 'button' },
      ...createDefaultMocks(),
    });
    const button = wrapper.find('.custom-button');
    expect(button.exists()).toBe(true);
    expect(button.element.style.width).toBe('100%');
    expect(button.element.style.display).toBe('flex');
  });

  it('previews the text of a block being moved', () => {
    const wrapper = shallowMount(LandingPageInsertGhost, {
      props: {
        type: 'button',
        block: { id: 'b-btn', type: 'button', props: { text: 'Join now' } },
      },
      ...createDefaultMocks(),
    });
    expect(wrapper.text()).toContain('Join now');
  });

  it('shows heading copy without html tags', () => {
    const wrapper = shallowMount(LandingPageInsertGhost, {
      props: {
        type: 'heading',
        block: {
          id: 'b-h',
          type: 'heading',
          props: { text: '<b>Welcome</b> <i>camp</i>' },
        },
      },
      ...createDefaultMocks(),
    });
    expect(wrapper.text()).toContain('Welcome camp');
    expect(wrapper.text()).not.toContain('<b>');
    expect(wrapper.text()).not.toContain('<i>');
  });
});

describe('LandingPageDragPreview.vue', () => {
  it('follows the pointer while dragging', async () => {
    const wrapper = mount(LandingPageDragPreview, {
      props: { active: true, label: 'Heading' },
      attachTo: document.body,
    });
    await wrapper.vm.$nextTick();
    wrapper.vm.onDragOver({ clientX: 40, clientY: 80 });
    const chip = document.querySelector('[data-drag-preview]');
    expect(chip).toBeTruthy();
    expect(chip.style.transform).toBe('translate(56px, 96px)');
    wrapper.unmount();
  });
});
