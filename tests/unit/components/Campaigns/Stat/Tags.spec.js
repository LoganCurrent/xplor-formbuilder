import Tags from '@/components/Campaigns/Campaign/Stats/Tags.vue';
import { shallowMount } from '@vue/test-utils';

describe('Tags.vue', () => {
  const createWrapper = (tags, row) => {
    return shallowMount(Tags, {
      propsData: {
        header: { tags },
        row,
      },
    });
  };

  it('renders tags whose condition returns true', () => {
    const tags = [
      {
        label: 'TagA',
        condition: (row) => row.id === 1,
      },
      {
        label: 'tagb',
        condition: (row) => row.name === 'Test',
      },
    ];

    const row = { id: 1, name: 'Test' };

    const wrapper = createWrapper(tags, row);

    expect(wrapper.find('[data-testid="table-cell-tag:taga:1"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="table-cell-tag:tagb:1"]').exists()).toBe(
      true
    );
  });

  it('does not render tags whose condition returns false', () => {
    const tags = [
      {
        label: 'InvisibleTag',
        condition: (row) => row.id > 100,
      },
    ];

    const row = { id: 99 };

    const wrapper = createWrapper(tags, row);

    expect(
      wrapper.find('[data-testid="table-cell-tag:invisibletag:99"]').exists()
    ).toBe(false);
  });
});
