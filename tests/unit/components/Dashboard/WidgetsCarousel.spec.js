import WidgetsCarousel from '@/components/Dashboard/WidgetsCarousel/WidgetsCarousel.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('WidgetsCarousel', () => {
  let wrapper;
  beforeEach(() => {
    wrapper = mount(WidgetsCarousel, {
      global: {
        ...createDefaultMocks().global,
      },
    });
  });

  it('renders slider container', async () => {
    wrapper.setData({
      currentSlide: 1,
    });
    await nextTick();

    const sliderContainer = wrapper.find('.slider-container');
    expect(sliderContainer.exists()).toBe(true);
  });

  it('renders correct active slide class', async () => {
    wrapper.setData({
      currentSlide: 1,
    });
    await nextTick();

    expect(wrapper.find('.slide-2').exists()).toBe(false);

    wrapper.vm.currentSlide = 2;
    await nextTick();

    expect(wrapper.find('.slide-2').exists()).toBe(true);
  });

  it('renders right gradient overlay and hide left gradient overlay if current slide is 1', async () => {
    wrapper.setData({
      currentSlide: 1,
    });
    await nextTick();

    expect(wrapper.find('.right-gradient-overlay').exists()).toBe(true);
    expect(wrapper.find('.left-radient-overlay').exists()).toBe(false);
  });

  it('renders left gradient overlay and hide right gradient overlay if current slide is 2', async () => {
    wrapper.setData({
      currentSlide: 2,
    });
    await nextTick();

    expect(wrapper.find('.right-gradient-overlay').exists()).toBe(false);
    expect(wrapper.find('.left-gradient-overlay').exists()).toBe(true);
  });

  it('renders two dots for carousel, and first one is active if current slide is 1', async () => {
    wrapper.setData({
      currentSlide: 1,
    });
    await nextTick();

    const dots = wrapper.findAll('[data-test-dot]');
    expect(dots.length).toBe(2);
    expect(dots.at(0).classes()).toContain('active');
  });

  it('clicking on the second dot of the carousel sets the current slide to 2, and the second dot has the active class', async () => {
    wrapper.setData({
      currentSlide: 1,
    });
    await nextTick();

    const dots = wrapper.findAll('[data-test-dot]');
    const secondDot = dots.at(1);
    await secondDot.trigger('click');

    expect(wrapper.vm.currentSlide).toBe(2);
    expect(dots.at(1).classes()).toContain('active');
  });
});
