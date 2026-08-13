import { mount } from '@vue/test-utils';
import FormDesignEdit from '@/components/Forms/Form/FormDesignEdit.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('FormDesignEdit.vue', () => {
  const formDesignEditProps = {
    form: {
      id: 10951,
      uuid: '6d1ab78a-b661-48a7-ac07-42f93e74e68f',
      legacy: false,
      waiver: false,
      account_id: 2868,
      contact_list_id: null,
      name: 'notification test',
      email: null,
      settings: {
        sync: {
          active: false,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'marianatek',
        },
      },
    },
    template: {
      id: 1,
      name: 'Simple',
      html: "<!DOCTYPE html><html class=no-js><head>  <meta charset=utf-8>  <meta http-equiv=X-UA-Compatible content=IE=edge>  <title></title>  <meta name=viewport content=width=device-width, initial-scale=1>  <!-- [if lt IE 9]><script src=https://cdnjs.cloudflare.com/ajax/libs/html5shiv/3.7.3/html5shiv.min.js type=text/javascript></script><![endif] -->  <script type=text/javascript>    var formUuid = '{{ uuid }}';  </script>  <link href=https://assets.brandbot.com/forms/css/chunk-vendors.css rel=stylesheet>  <link href=https://assets.brandbot.com/forms/css/app.css rel=stylesheet></head><body>  <div id=app v-cloak></div>  <script src=https://assets.brandbot.com/forms/js/chunk-vendors.js></script>  <script src=https://assets.brandbot.com/forms/js/app.js></script></body></html>",
      fields:
        '[{"key": "key-logo", "type": "image", "label": "Logo Image", "order": 0, "helper":"", "default": "https://assets.brandbot.com/accounts/2868/421463b8-7139-4523-8eb1-d2d48efd63f1.png", "required": true, "placeholder": "Logo"}, {"key": "key-logo-width", "type": "number", "label": "Logo Width", "order": 1, "helper": "", "default": 200, "advanced": true, "required": true, "placeholder": 100}, {"key": "key-page-header-color", "type": "color", "label": "Page Header Color", "order": 2, "helper": "", "default": "#FFFFFF", "advanced": true, "required": true, "placeholder": "#FFFFFF"}, {"type": "divider", "order": 3}, {"key": "key-page-color", "type": "color", "label": "Page Color", "order": 4, "helper": "", "default": "#F3F7F9", "required": true, "placeholder": "#FFFFFF"}, {"key": "key-page-text", "type": "text", "label": "ham crank", "order": 5, "helper": "crank", "default": "#F3F7F9", "required": true, "placeholder": "spiffy"},{"key": "key-page-text", "type": "textarea", "label": "are of interest", "order": 6, "helper": "fishcake", "default": "#F3F7F9", "required": true, "placeholder": "zippy"},{"key": "key-page-font-family", "type": "font-family", "label": "pick your fahnts yall", "order": 7, "helper": "faunty", "default": "#F3F7F9", "required": true, "placeholder": "faont"}]',
      image:
        'https://assets.brandbot.com/public/forms/7e9e651b-f91e-49c0-a257-e77d1969065c.png',
    },
    advanced: false,
    settings: {
      template: {
        id: 4,
      },
    },
    fonts: [
      {
        value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
        label: 'Palatino Linotype',
        safe: true,
      },
    ],
    formFields: {
      'key-logo':
        'https://assets.brandbot.com/accounts/2868/421463b8-7139-4523-8eb1-d2d48efd63f1.png',
      'key-logo-width': '200',
      'key-page-header-color': '#FFFFFF',
      'key-page-color': 'rgba(243, 247, 249, 1)',
      btn_color: '#35baff',
      btn_text: 'Submit',
      id: 1,
    },
  };

  const renderWrapper = () => {
    return mount(FormDesignEdit, {
      propsData: formDesignEditProps,
      ...createDefaultMocks(),
    });
  };

  it('Renders properly from default state', async () => {
    const wrapper = renderWrapper();
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Design this Form'
    );
    expect(wrapper.find('[data-test-advanced-link]').text()).toBe(
      'Show Advanced'
    );
    expect(wrapper.find('[data-test-save-exit]').text()).toBe('Save and Exit');
    expect(wrapper.find('[data-test-field-upload-image-button]').text()).toBe(
      'Change Image'
    );
    expect(wrapper.findAll('[data-test-field-label]').at(0).text()).toBe(
      'Logo Image'
    );
    expect(wrapper.findAll('[data-test-field-label]').at(1).text()).toBe(
      'Page Color'
    );
    expect(wrapper.findAll('[data-test-field-label]').at(2).text()).toBe(
      'ham crank'
    );
    expect(wrapper.findAll('[data-test-field-label]').at(3).text()).toBe(
      'are of interest'
    );
    expect(wrapper.findAll('[data-test-field-label]').at(4).text()).toBe(
      'pick your fahnts yall'
    );
    expect(wrapper.findAll('[data-test-helper-text]').at(2).text()).toBe(
      'crank'
    );
    expect(wrapper.findAll('[data-test-helper-text]').at(3).text()).toBe(
      'fishcake'
    );
    expect(wrapper.findAll('[data-test-helper-text]').at(4).text()).toBe(
      'faunty'
    );
    expect(wrapper.find('[data-test-field-text-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-field-select]').exists()).toBe(true);

    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    expect(apolloSelect.exists()).toBe(true);
    expect(wrapper.find('[data-test-preview-heading]').text()).toBe('Preview');
    expect(wrapper.find('[data-test-preview-iframe]').exists()).toBe(true);
  });

  it('Renders properly with user inputs', async () => {
    const wrapper = renderWrapper();
    // Set color picker (ApolloInputColor listens for xpl-input valueChange)
    const colorPicker = wrapper.find('[data-test-field-color-picker]');
    colorPicker.element.dispatchEvent(
      new CustomEvent('valueChange', { detail: '#F3F732' })
    );
    await nextTick();
    expect(wrapper.vm.formFields['key-page-color']).toBe('#F3F732');

    // set text area
    const pageTextinput = wrapper.find('[data-test-field-text-input]');
    expect(pageTextinput.exists()).toBe(true);

    // set font family using ApolloSelect
    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    apolloSelect.vm.$emit('update:modelValue', 'Times New Roman');
    apolloSelect.vm.$emit('input', 'Times New Roman');
    await nextTick();
    expect(wrapper.vm.formFields['key-page-font-family']).toBe(
      'Times New Roman'
    );
  });
});
