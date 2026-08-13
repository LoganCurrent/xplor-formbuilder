import { shallowMount } from '@vue/test-utils';
import CompanyProfileSettings from '@/components/Settings/CompanyProfileSettings.vue';
import { createDefaultMocks } from 'tests/test-helpers';
describe('CompanyProfileSettings.vue - newMergeTag Method', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = shallowMount(CompanyProfileSettings, {
      ...createDefaultMocks(),
      propsData: {
        currentAccount: {
          id: 1,
        },
      },
      data() {
        return {
          loading: false,
        };
      },
    });
  });

  it('renders company profile settings without merge tags section', () => {
    expect(wrapper.find('.merge-tag-header').exists()).toBe(false);
    expect(wrapper.find('#merge-tags-section-body').exists()).toBe(false);
    expect(wrapper.find('#merge-tags-section-tabs').exists()).toBe(false);
  });
});
