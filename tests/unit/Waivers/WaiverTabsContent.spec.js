// write a waiver test

import WaiverTabsContent from '@/components/Waivers/WaiverTabsContent.vue';
import { shallowMount } from '@vue/test-utils';
import WaiverTabsEnum from '@/components/Waivers/WaiverTabs.enum';
import waiver from 'tests/mock-data/waivers';
import store from '@/store';

jest.mock('@/store', () => ({
  getters: {
    currentUserActiveVendor: 'some vendor',
    featureFlags: {
      enableWaiverEmbed: false,
    },
  },
}));

jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

describe('WaiverTabsContent.vue', () => {
  beforeEach(() => {
    // Reset vendor to default before each test
    store.getters.currentUserActiveVendor = 'some vendor';
    store.getters.featureFlags.enableWaiverEmbed = false;
  });

  it('renders correct content when activeTab is passed', async () => {
    const wrapper = shallowMount(WaiverTabsContent, {
      propsData: {
        activeTab: WaiverTabsEnum.CREATE,
        form: waiver,
      },
    });
    expect(wrapper.find('[data-test-waiver-builder]').exists()).toBe(true);
    await wrapper.setProps({ activeTab: WaiverTabsEnum.DESIGN });
    expect(wrapper.find('[data-test-waiver-design]').exists()).toBe(true);
    await wrapper.setProps({ activeTab: WaiverTabsEnum.INSIGHTS });
    expect(wrapper.find('[data-test-waiver-insights]').exists()).toBe(true);
    await wrapper.setProps({ activeTab: WaiverTabsEnum.MKTING });
    expect(wrapper.find('[data-test-waiver-mkting]').exists()).toBe(true);
    await wrapper.setProps({ activeTab: WaiverTabsEnum.ADVANCED });
    expect(wrapper.find('[data-test-waiver-advanced]').exists()).toBe(true);
    await wrapper.setProps({ activeTab: WaiverTabsEnum.HQ_SYNC_MANAGER });
    expect(wrapper.find('[data-test-waiver-hqsync-manager]').exists()).toBe(
      true
    );
  });

  it('renders WaiverAdvancedMbo when vendor is mindbody', () => {
    store.getters.currentUserActiveVendor = 'mindbody';
    const wrapper = shallowMount(WaiverTabsContent, {
      propsData: {
        activeTab: WaiverTabsEnum.ADVANCED,
        form: waiver,
      },
    });
    expect(wrapper.find('[data-test-waiver-advanced-mbo]').exists()).toBe(true);
  });

  it('renders WaiverAdvancedMT when vendor is marianatek', () => {
    store.getters.currentUserActiveVendor = 'marianatek';
    const wrapper = shallowMount(WaiverTabsContent, {
      propsData: {
        activeTab: WaiverTabsEnum.ADVANCED,
        form: waiver,
      },
    });
    expect(wrapper.find('[data-test-waiver-advancedmt]').exists()).toBe(true);
  });

  it('renders FormEmbed component when EMBED tab is active', async () => {
    store.getters.featureFlags.enableWaiverEmbed = true;
    const wrapper = shallowMount(WaiverTabsContent, {
      propsData: {
        activeTab: WaiverTabsEnum.EMBED,
        form: waiver,
      },
    });
    expect(wrapper.find('[data-test-waiver-embed]').exists()).toBe(true);
  });
});
