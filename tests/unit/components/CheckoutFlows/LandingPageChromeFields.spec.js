import { mount, shallowMount } from '@vue/test-utils';
import LandingPageChromeFields from '@/components/CheckoutFlows/LandingPageChromeFields.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('LandingPageChromeFields.vue', () => {
  const fields = [
    { key: 'key-logo', type: 'image', label: 'Logo Image', order: 0 },
  ];

  it('emits clear-image for the logo field', () => {
    const wrapper = shallowMount(LandingPageChromeFields, {
      props: {
        fields,
        formFields: { 'key-logo': 'https://example.com/logo.png' },
        fieldErrors: {},
        fontChoices: [],
      },
      ...createDefaultMocks(),
    });

    wrapper.vm.clearImage(fields[0]);
    expect(wrapper.emitted('clear-image')[0][0]).toBe('key-logo');
  });

  it('shows change and remove actions side by side for the logo field', () => {
    const mocks = createDefaultMocks();
    const wrapper = mount(LandingPageChromeFields, {
      props: {
        fields,
        formFields: { 'key-logo': 'https://example.com/logo.png' },
        fieldErrors: {},
        fontChoices: [],
      },
      ...mocks,
      global: {
        ...mocks.global,
        stubs: {
          ...mocks.global.stubs,
          BBForm: { template: '<form><slot /></form>' },
          BBFormItem: { template: '<div class="bb-form-item"><slot /></div>' },
          ApolloInputFile: { template: '<div><slot /></div>' },
          ApolloButton: { template: '<button type="button"><slot /></button>' },
        },
      },
    });

    expect(wrapper.find('.image-field-preview').exists()).toBe(false);
    expect(wrapper.find('.image-field-actions').exists()).toBe(true);
    expect(wrapper.text()).toContain('Change Image');
    expect(wrapper.text()).toContain('Remove');
  });

  it('emits preview-font while hovering a font option', () => {
    const wrapper = shallowMount(LandingPageChromeFields, {
      props: {
        fields: [
          {
            key: 'key-page-font-family',
            type: 'font-family',
            label: 'Font',
            order: 1,
          },
        ],
        formFields: { 'key-page-font-family': 'Avenir' },
        fieldErrors: {},
        fontChoices: [],
      },
      ...createDefaultMocks(),
    });

    wrapper.vm.onFontPreview('Roboto');
    expect(wrapper.emitted('preview-font')[0][0]).toBe('Roboto');
  });

  it('emits update-field instead of mutating formFields in place', () => {
    const wrapper = shallowMount(LandingPageChromeFields, {
      props: {
        fields: [
          {
            key: 'key-page-color',
            type: 'color',
            label: 'Background',
            order: 2,
          },
        ],
        formFields: { 'key-page-color': '#ffffff' },
        fieldErrors: {},
        fontChoices: [],
      },
      ...createDefaultMocks(),
    });

    wrapper.vm.onFieldInput(
      { key: 'key-page-color', type: 'color' },
      '#000000'
    );
    expect(wrapper.emitted('update-field')[0][0]).toEqual({
      key: 'key-page-color',
      value: '#000000',
      coalesceKey: 'chrome:color:key-page-color',
    });
    expect(wrapper.vm.formFields['key-page-color']).toBe('#ffffff');

    wrapper.vm.onFieldCommit({ key: 'key-page-color', type: 'color' });
    expect(wrapper.emitted('end-history-gesture')).toBeTruthy();
  });
});
