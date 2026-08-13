import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import WaiverDesign from '@/components/Waivers/Waiver/WaiverDesign.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  updateForm: jest.fn().mockResolvedValue({ message: 'Success' }),
  getTemplatesForm: jest.fn().mockResolvedValue({ templates: [] }),
  getTemplateFormPreview: jest
    .fn()
    .mockResolvedValue({ html: '<html></html>' }),
}));
describe('WavierDesign.vue', () => {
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
      waiver: true,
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
    editVanity: false,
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
    const wrapper = mount(WaiverDesign, {
      ...createDefaultMocks({
        getters: { currentUserActiveVendor: 'marianatek' },
      }),
      propsData: formDesignProps,
    });

    expect(wrapper.find('.header div').text()).toBe('Preview');
    expect(wrapper.find('[data-test-template-preview]').exists()).toBe(true);
  });

  it('Updates currentUrl when saveVanity is called successfully', async () => {
    const originalEnv = process.env.VUE_APP_FORMS_BASE_URL;
    process.env.VUE_APP_FORMS_BASE_URL = 'https://forms.example.com';

    const testFormProps = {
      ...formDesignProps,
      form: {
        ...formDesignProps.form,
        settings: {
          ...formDesignProps.form.settings,
          subdomain: formDesignProps.form.subdomain,
        },
      },
    };

    const mocksOpts = createDefaultMocks({
      getters: { currentUserActiveVendor: 'marianatek' },
    });
    const wrapper = mount(WaiverDesign, {
      ...mocksOpts,
      propsData: testFormProps,
    });

    const newVanity = 'new-vanity-url';
    wrapper.setData({
      editVanity: true,
      settings: {
        ...wrapper.vm.settings,
        vanity: newVanity,
      },
    });

    api.updateForm.mockResolvedValueOnce({
      message: 'Vanity URL updated successfully',
    });

    const initialUrl = wrapper.vm.currentUrl;
    wrapper.vm.saveVanity();
    await flushPromises();

    const expectedUrl = `${process.env.VUE_APP_FORMS_BASE_URL}/${testFormProps.form.settings.subdomain}/waivers/${newVanity}.html`;
    expect(wrapper.vm.currentUrl).toBe(expectedUrl);
    expect(wrapper.vm.currentUrl).not.toBe(initialUrl);

    expect(api.updateForm).toHaveBeenCalledWith(testFormProps.form.id, {
      vanity: newVanity,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Vanity URL updated successfully' },
    });
    expect(wrapper.vm.editVanity).toBe(false);
    process.env.VUE_APP_FORMS_BASE_URL = originalEnv;
  });
});
