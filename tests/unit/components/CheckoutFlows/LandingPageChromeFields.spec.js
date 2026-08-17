import { shallowMount } from '@vue/test-utils';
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
});
