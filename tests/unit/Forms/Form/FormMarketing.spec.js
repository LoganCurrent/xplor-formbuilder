import { mount } from '@vue/test-utils';
import FormMarketing from '@/components/Forms/Form/FormMarketing.vue';
import numeral from 'numeral';
import { createDefaultMocks } from 'tests/test-helpers';

const formMarketingMocks = () =>
  createDefaultMocks({}, {
    $filters: {
      ...createDefaultMocks().mocks.$filters,
      prettyNumber: (number) => numeral(number).format('0,0[.]00'),
    },
  });

describe('FormMarketing.vue', () => {
  const formMarketingProps = {
    form: {
      id: 11047,
      uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
      legacy: false,
      waiver: false,
      account_id: 2868,
      contact_list_id: null,
      name: "Tot's Test",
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
        vanity: 'tots-test-cCGD8s',
        redirect: {
          url: '',
          active: false,
          message: 'You have successfully completed your form!',
        },
        template: {
          id: 1,
          btn_text: 'Submit',
          'key-logo':
            'https://assets.brandbot.com/accounts/2868/421463b8-7139-4523-8eb1-d2d48efd63f1.png',
          btn_color: '#35baff',
          'key-logo-width': '200',
          'key-page-color': '#F3F7F9',
          'key-page-header-color': '#FFFFFF',
        },
        marketing: { pixel: '' },
        notification: { email: '', active: false },
        referral_types: [],
      },
    },
    isLoading: false,
    settings: {
      pixel: {
        id: null,
        pageView: true,
        lead: true,
      },
    },
  };
  it('Renders properly from default state, shallow', async () => {
    const wrapper = mount(FormMarketing, {
      ...formMarketingMocks(),
      propsData: formMarketingProps,
    });
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Marketing Tracking'
    );
    expect(
      wrapper.find('[data-test-pixel-help-text]').text().replace(/\s\s+/g, ' ')
    ).toBe(
      'For more help, head to the Facebook Pixel Implementation documentation.'
    );
    expect(
      wrapper.find('[data-test-pixel-label]').text().replace(/\s\s+/g, ' ')
    ).toBe('Facebook Pixel');
    expect(
      wrapper.find('[data-test-events-header]').text().replace(/\s\s+/g, ' ')
    ).toBe('What events would you like to track on your Hosted Form?');

    expect(wrapper.find('[data-test-pixel-id-input]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-pageview-check]').text().replace(/\s\s+/g, ' ')
    ).toBe('PageView Event');
    expect(
      wrapper.find('[data-test-lead-check]').text().replace(/\s\s+/g, ' ')
    ).toBe('Lead Event');
    expect(wrapper.find('[data-test-save]').text().replace(/\s\s+/g, ' ')).toBe(
      'Save'
    );
  });
  it('Renders properly from default state, shallow', async () => {
    const wrapper = mount(FormMarketing, {
      ...formMarketingMocks(),
      propsData: formMarketingProps,
    });
    // set pixel id
    const pixelIdInput = wrapper.find('[data-test-pixel-id-input]');
    expect(pixelIdInput.exists()).toBe(true);
  });

  it('disables save button when form is archived', async () => {
    const archivedFormProps = {
      form: {
        ...formMarketingProps.form,
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
    };

    const wrapper = mount(FormMarketing, {
      ...formMarketingMocks(),
      propsData: archivedFormProps,
    });

    const saveButton = wrapper.find('[data-test-save]');
    expect(saveButton.attributes('disabled')).toBeDefined();
  });
});
