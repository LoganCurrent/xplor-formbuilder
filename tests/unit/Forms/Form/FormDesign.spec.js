import { mount } from '@vue/test-utils';
import FormDesign from '@/components/Forms/Form/FormDesign.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('FormDesign.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const formDesignProps = {
    utm: {
      campaign: '',
      medium: '',
      source: '',
    },
    form: {
      id: 11131,
      uuid: 'b0721449-4dbd-485f-8cee-9981a1c3ad57',
      legacy: false,
      waiver: false,
      account_id: 333,
      contact_list_id: null,
      name: 'btan test',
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
          vendor: 'mindbody',
        },
        vanity: 'somethingasdas',
        redirect: {
          url: '',
          active: false,
          message: 'You have successfully completed your form!',
        },
        template: {
          id: 1,
          btn_text: 'Submit',
          'key-logo':
            'https://assets.brandbot.com/accounts/333/d980bc8a-6dec-429a-8ba8-6b77457ef239.png',
          btn_color: '#35baff',
          'key-logo-width': '200',
          'key-page-color': '#FFFFFF',
          'key-page-header-color': '#FFFFFF',
        },
        marketing: { pixel: '' },
        notification: { email: '', active: false },
        referral_types: [
          'Yellow Pages',
          'Another Client',
          'Radio',
          'Internet',
          'Newspaper',
          'Flyer',
        ],
      },
      published: 0,
      created_at: '2021-09-20 15:08:43',
      updated_at: '2021-09-24 05:15:57',
      deleted_at: null,
      parent_form_id: null,
      all_time: 0,
      last_30: 0,
      subdomain: 'brandbot-demo',
    },
    templates: [],
    loading: false,
    edit: false,
    editVanity: true,
    currentUrl: 'https://subdomain.brandbot.io/forms/settings-vanity.html',
    settings: {
      template: {
        id: 1,
        btn_text: 'Submit',
        'key-logo':
          'https://assets.brandbot.com/accounts/333/d980bc8a-6dec-429a-8ba8-6b77457ef239.png',
        btn_color: '#35baff',
        'key-logo-width': '200',
        'key-page-color': '#FFFFFF',
        'key-page-header-color': '#FFFFFF',
      },
      vanity: 'henchman',
    },
    vanityRules: {
      vanity: [
        {
          validator: {
            _custom: {
              type: 'function',
              display: '<span>ƒ</span> checkVanity(rule, value, callback)',
            },
          },
          trigger: 'change',
        },
      ],
    },
  };
  it('Renders properly from default state', async () => {
    const wrapper = mount(FormDesign, {
      ...mocksOpts,
      propsData: formDesignProps,
    });
    expect(wrapper.find('div').attributes().currenturl).toBe(
      'https://subdomain.brandbot.io/forms/settings-vanity.html'
    );
    expect(wrapper.find('[data-test-header]').text()).toBe('Form Design');
    expect(wrapper.find('[data-test-header-hosted-url]').text()).toBe(
      'URL for your Hosted Form'
    );
    expect(wrapper.find('[data-test-current-url-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-url-copy-button]').text()).toBe('Copy');
    expect(wrapper.find('[data-test-template-preview-header]').text()).toBe(
      'Preview'
    );
    expect(wrapper.find('[data-test-template-edit-button]').text()).toBe(
      'Edit Design'
    );
    expect(wrapper.find('.header div').text()).toBe('Preview');
    expect(wrapper.find('[data-test-template-preview]').exists()).toBe(true);
  });
  it('Renders properly with user input', async () => {
    const wrapper = mount(FormDesign, {
      ...mocksOpts,
      propsData: formDesignProps,
    });
    // button click to edit the url for hosted form
    expect(wrapper.find('[data-test-url-edit-button]').text()).toBe(
      'Edit Form URL'
    );
    const editUrlButton = wrapper.find('[data-test-url-edit-button]');
    await editUrlButton.trigger('click');
    await wrapper.setData({ editVanity: true });
    // edit the url
    // const editUrlInput = wrapper.find('[data-test-url-input]');
    // await editUrlInput.setValue('marsattacks');
    // expect(wrapper.vm.settings.vanity).toBe('marsattacks');
    // save the url change
    const saveUrl = wrapper.find('[data-test-save-button]');
    await saveUrl.trigger('click');
    await wrapper.setData({ editVanity: false });
    expect(wrapper.find('[data-test-url-edit-button]').exists()).toBe(true);
  });

  it('Url editing is not permitted when the form is locked', async () => {
    const propsData = Object.assign({}, formDesignProps);
    propsData.form.access = 'READ_ONLY';
    const wrapper = mount(FormDesign, {
      propsData,
      ...mocksOpts,
    });
    // button click to edit the url for hosted form
    expect(wrapper.find('[data-test-url-edit-button]').element.disabled).toBe(
      true
    );
  });

  it('returns true for isDisabled computed when form is archived', async () => {
    const archivedFormProps = {
      form: {
        ...formDesignProps.form,
        access: 'STANDARD',
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
      utm: { source: '', medium: '', campaign: '' },
    };

    const wrapper = mount(FormDesign, {
      ...mocksOpts,
      propsData: archivedFormProps,
    });

    expect(wrapper.vm.isDisabled).toBe(true);
  });
});
