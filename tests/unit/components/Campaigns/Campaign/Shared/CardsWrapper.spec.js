import { shallowMount } from '@vue/test-utils';
import CardsWrapper from '@/components/Campaigns/Campaign/Shared/CardsWrapper.vue';

describe('StatBoxesWrapper.vue', () => {
  it('renders slot content', () => {
    const wrapper = shallowMount(CardsWrapper, {
      propsData: { statCount: 3 },
      slots: {
        default: '<div class="slot-content">Test Slot</div>',
      },
    });

    expect(wrapper.find('.slot-content').exists()).toBe(true);
    expect(wrapper.text()).toContain('Test Slot');
  });

  it('uses "stats" class when statCount <= 5', () => {
    const wrapper = shallowMount(CardsWrapper, {
      propsData: { statCount: 3 },
    });

    expect(wrapper.classes()).toContain('stats');
    expect(wrapper.classes()).not.toContain('stats-scroll');
  });

  it('uses "stats-scroll" class when statCount > 5', () => {
    const wrapper = shallowMount(CardsWrapper, {
      propsData: { statCount: 6 },
    });

    expect(wrapper.classes()).toContain('stats-scroll');
    expect(wrapper.classes()).not.toContain('stats');
  });

  it('sets maxWidth based on containerId when mounted', () => {
    const mockId = 'test-container';
    const mockWidth = 800;
    const div = document.createElement('div');
    div.id = mockId;
    div.getBoundingClientRect = () => ({ width: mockWidth });
    document.body.appendChild(div);

    const wrapper = shallowMount(CardsWrapper, {
      propsData: {
        statCount: 2,
        containerId: mockId,
      },
    });

    expect(wrapper.vm.maxWidth).toBe(`${mockWidth - 50}px`);

    document.body.removeChild(div);
  });

  it('keeps default maxWidth if containerId is not provided', () => {
    const wrapper = shallowMount(CardsWrapper, {
      propsData: { statCount: 1 },
    });

    expect(wrapper.vm.maxWidth).toBe('980px');
  });
});
