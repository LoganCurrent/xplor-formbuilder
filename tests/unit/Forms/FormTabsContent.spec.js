// write a waiver test

import { shallowMount } from '@vue/test-utils';
import store from '@/store';
import FormTabsContent from '@/components/Forms/FormTabsContent.vue';
import FormTabsEnum from '@/components/Forms/FormTabs.enum';
import forms from 'tests/mock-data/forms';

jest.mock('@/store', () => ({
  getters: {
    currentUserActiveVendor: 'Brandbot',
  },
}));

jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

describe('FormTabsContent.vue', () => {
  it('renders correct content when activeTab is passed', async () => {
    const wrapper = shallowMount(FormTabsContent, {
      propsData: {
        activeTab: FormTabsEnum.CREATE,
        form: forms.hq,
      },
    });
    expect(wrapper.find('[data-test-form-builder]').exists()).toBe(true);

    await wrapper.setProps({ activeTab: FormTabsEnum.DESIGN });
    expect(wrapper.find('[data-test-form-design]').exists()).toBe(true);

    await wrapper.setProps({ activeTab: FormTabsEnum.ADVANCED });
    expect(wrapper.find('[data-test-form-advanced]').exists()).toBe(true);

    await wrapper.setProps({ activeTab: FormTabsEnum.INSIGHTS });
    expect(wrapper.find('[data-test-form-insights]').exists()).toBe(true);

    // when the vendor is mindbody, render Advanced options for mindbody
    store.getters.currentUserActiveVendor = 'mindbody';
    await wrapper.setProps({ activeTab: FormTabsEnum.ADVANCED });
    expect(wrapper.find('[data-test-form-advanced-mbo]').exists()).toBe(true);

    await wrapper.setProps({ activeTab: FormTabsEnum.MKTING });
    expect(wrapper.find('[data-test-form-mkting]').exists()).toBe(true);

    await wrapper.setProps({ activeTab: FormTabsEnum.HQ_SYNC_MANAGER });
    expect(wrapper.find('[data-test-form-hqsync-manager]').exists()).toBe(true);

    // when the vendor is marianatek, render Advanced options for marianatek
    store.getters.currentUserActiveVendor = 'marianatek';
    await wrapper.setProps({ activeTab: FormTabsEnum.ADVANCED });
    expect(wrapper.find('[data-test-form-advanced-one-click]').exists()).toBe(
      true
    );
  });
});
