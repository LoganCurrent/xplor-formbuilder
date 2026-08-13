import { computed, defineComponent, h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import {
  provideSegmentOverviewLoading,
  useSegmentOverviewLoading,
} from '@/utils/useSegmentOverviewLoading';

const Child = defineComponent({
  setup() {
    const { isLoading, withLoading } = useSegmentOverviewLoading();
    const startChildLoading = () =>
      withLoading(() => new Promise((resolve) => setTimeout(resolve, 50)));
    return () =>
      h('div', {
        'data-loading': String(isLoading.value),
        onClick: startChildLoading,
      });
  },
});

const Parent = defineComponent({
  props: {
    externalLoading: { type: Boolean, default: false },
  },
  setup(props) {
    provideSegmentOverviewLoading([computed(() => props.externalLoading)]);
    return () => h(Child);
  },
});

describe('useSegmentOverviewLoading', () => {
  it('shares loading state across child components', async () => {
    const wrapper = mount(Parent);

    expect(wrapper.find('div').attributes('data-loading')).toBe('false');

    await wrapper.find('div').trigger('click');
    await nextTick();

    expect(wrapper.find('div').attributes('data-loading')).toBe('true');
  });

  it('includes external loading sources', async () => {
    const wrapper = mount(Parent, { props: { externalLoading: true } });

    expect(wrapper.find('div').attributes('data-loading')).toBe('true');
  });

  it('returns a local loading context when provider is missing', async () => {
    const Consumer = defineComponent({
      setup() {
        const { isLoading, withLoading } = useSegmentOverviewLoading();
        const startChildLoading = () =>
          withLoading(() => new Promise((resolve) => setTimeout(resolve, 50)));
        return () =>
          h('div', {
            'data-loading': String(isLoading.value),
            onClick: startChildLoading,
          });
      },
    });

    const wrapper = mount(Consumer);
    expect(wrapper.find('div').attributes('data-loading')).toBe('false');

    await wrapper.find('div').trigger('click');
    await nextTick();

    expect(wrapper.find('div').attributes('data-loading')).toBe('true');
  });
});
