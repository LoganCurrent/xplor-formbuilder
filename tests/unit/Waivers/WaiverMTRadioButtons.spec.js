import { mount } from '@vue/test-utils';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import WaiverMTRadioButtons from '@/components/Waivers/Waiver/WaiverMTRadioButtons.vue';
import waiver from 'tests/mock-data/waivers';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('WaiverMTRadioButtons.vue', () => {
  const createWrapper = (props = {}) => {
    const TestWrapper = {
      components: { WaiverMTRadioButtons },
      template:
        '<form><WaiverMTRadioButtons v-bind="$attrs" v-on="$listeners" /></form>',
    };

    return mount(TestWrapper, {
      ...createDefaultMocks(),
      propsData: {
        form: {
          ...waiver,
          settings: { sync: { update_mt_user: false } },
        },
        isLocked: false,
        showRadioButtons: true,
        ...props,
      },
    });
  };

  it('renders HQ radio buttons when showRadioButtons is true', () => {
    const wrapper = createWrapper();

    expect(wrapper.text()).toContain('Do you want to update contact fields');
    expect(wrapper.text()).toContain(
      'Do you want to update contact fields when they fill out this waiver?'
    );
    expect(
      wrapper.find('[data-test-vendor-sync-toggle-radio-hq]').exists()
    ).toBe(true);
  });

  it('does not render when showRadioButtons is false', () => {
    const wrapper = createWrapper({ showRadioButtons: false });

    expect(wrapper.text()).not.toContain(
      'Do you want to update contact fields'
    );
  });

  it('initializes MT integration setting correctly', () => {
    const wrapper = createWrapper({
      form: {
        ...waiver,
        settings: { sync: { update_mt_user: true } },
      },
    });

    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);
    expect(radioComponent.vm.mtIntegration).toBe(true);
  });

  it('emits mt-integration-change event when radio button changes', () => {
    const wrapper = createWrapper();
    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);

    radioComponent.vm.onMTIntegrationChange(true);

    expect(radioComponent.emitted('mt-integration-change')).toBeTruthy();
    expect(radioComponent.emitted('mt-integration-change')[0]).toEqual([true]);
  });

  it('emits correct values for both true and false selections', () => {
    const wrapper = createWrapper();
    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);

    radioComponent.vm.onMTIntegrationChange(true);
    expect(radioComponent.emitted('mt-integration-change')[0]).toEqual([true]);

    radioComponent.vm.onMTIntegrationChange(false);
    expect(radioComponent.emitted('mt-integration-change')[1]).toEqual([false]);
  });

  it('handles missing form settings gracefully', () => {
    const wrapper = createWrapper({
      form: {
        ...waiver,
        settings: null,
      },
    });

    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);
    expect(radioComponent.vm.mtIntegration).toBe(false);
  });

  it('handles missing sync settings gracefully', () => {
    const wrapper = createWrapper({
      form: {
        ...waiver,
        settings: {},
      },
    });

    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);
    expect(radioComponent.vm.mtIntegration).toBe(false);
  });

  it('is disabled when isLocked prop is true', () => {
    const wrapper = createWrapper({ isLocked: true });

    const radioGroup = wrapper
      .findComponent(WaiverMTRadioButtons)
      .findComponent(ApolloChoicelist);
    expect(radioGroup.props('disabled')).toBe(true);
  });

  it('is enabled when isLocked prop is false', () => {
    const wrapper = createWrapper({ isLocked: false });

    const radioGroup = wrapper
      .findComponent(WaiverMTRadioButtons)
      .findComponent(ApolloChoicelist);
    expect(radioGroup.props('disabled')).toBe(false);
  });

  it('updates local state when onMTIntegrationChange is called', () => {
    const wrapper = createWrapper();
    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);

    expect(radioComponent.vm.mtIntegration).toBe(false);

    radioComponent.vm.onMTIntegrationChange(true);
    expect(radioComponent.vm.mtIntegration).toBe(true);

    radioComponent.vm.onMTIntegrationChange(false);
    expect(radioComponent.vm.mtIntegration).toBe(false);
  });

  it('has correct test attributes for HQ identification', () => {
    const wrapper = createWrapper();

    expect(wrapper.find('[data-test-integration-label-hq]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-vendor-sync-toggle-radio-hq]').exists()
    ).toBe(true);
  });

  it('displays correct label text', () => {
    const wrapper = createWrapper();

    expect(wrapper.text()).toContain(
      'Do you want to update contact fields when they fill out this waiver?'
    );
  });

  it('displays correct radio button labels', () => {
    const wrapper = createWrapper();

    expect(wrapper.text()).toContain(
      'Do you want to update contact fields when they fill out this waiver?'
    );
    expect(
      wrapper.find('[data-test-vendor-sync-toggle-radio-hq]').exists()
    ).toBe(true);
  });

  it('does not render when showRadioButtons is false even with null settings', () => {
    const wrapper = createWrapper({
      form: { ...waiver, settings: null },
      showRadioButtons: false,
    });

    expect(wrapper.find('bb-form-item').exists()).toBe(false);
  });

  it('radio group has correct v-model binding', () => {
    const wrapper = createWrapper({
      form: {
        ...waiver,
        settings: { sync: { update_mt_user: true } },
      },
    });

    const radioGroup = wrapper
      .findComponent(WaiverMTRadioButtons)
      .findComponent(ApolloChoicelist);
    expect(radioGroup.props('modelValue') ?? radioGroup.props('value')).toBe(
      true
    );
  });

  it('radio group triggers input event correctly', async () => {
    const wrapper = createWrapper();
    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);
    const radioGroup = radioComponent.findComponent(ApolloChoicelist);

    radioGroup.vm.$emit('update:modelValue', true);
    radioGroup.vm.$emit('input', true);
    await nextTick();

    expect(radioComponent.emitted('mt-integration-change')).toBeTruthy();
    expect(radioComponent.emitted('mt-integration-change')[0]).toEqual([true]);
  });

  it('watcher updates mtIntegration when form.settings.sync.update_mt_user changes', async () => {
    const wrapper = createWrapper({
      form: {
        ...waiver,
        settings: { sync: { update_mt_user: false } },
      },
    });

    const radioComponent = wrapper.findComponent(WaiverMTRadioButtons);
    expect(radioComponent.vm.mtIntegration).toBe(false);

    // Update the form prop to trigger the watcher
    await wrapper.setProps({
      form: {
        ...waiver,
        settings: { sync: { update_mt_user: true } },
      },
    });

    expect(radioComponent.vm.mtIntegration).toBe(true);
  });
});
