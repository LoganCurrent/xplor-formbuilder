import { mount } from '@vue/test-utils';
import StatBox from '@/components/Campaigns/Campaign/Stats/StatBox.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('StatBox.vue', () => {
  let wrapper;

  beforeAll(() => {
    wrapper = mount(StatBox, {
      data() {
        return {};
      },
      ...createDefaultMocks(),
    });
  });

  afterAll(() => {
    wrapper?.unmount();
  });

  it('renders correct box title', async () => {
    wrapper.setProps({
      title: 'Alternative Exit',
    });
    await nextTick();
    const title = wrapper.find('[data-test-stat-box-title]');

    expect(title.exists()).toBe(true);
    expect(title.text()).toBe('Alternative Exit');
  });

  it('renders box icon', async () => {
    wrapper.setProps({
      title: 'Alternative Exit',
      tooltip: 'Tooltip',
    });
    await nextTick();
    const icon = wrapper.find('[data-test-stat-box-icon]');

    expect(icon.exists()).toBe(true);
  });

  it('has tooltip with correct text', async () => {
    wrapper.setProps({
      title: 'Alternative Exit',
      tooltip: 'Test tooltip text',
    });
    await nextTick();
    expect(wrapper.props('tooltip')).toBe('Test tooltip text');
    expect(wrapper.find('[data-test-tooltip]').exists()).toBe(true);
  });
});
