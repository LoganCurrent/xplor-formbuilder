import { mount } from '@vue/test-utils';
import FormInsights from '@/components/Forms/Form/FormInsights.vue';
import numeral from 'numeral';
import moment from 'moment';
import { createDefaultMocks } from 'tests/test-helpers';

const formInsightsMocks = () =>
  createDefaultMocks({}, {
    $filters: {
      prettyNumber: (number) => numeral(number).format('0,0[.]00'),
      humanDate: (date) => moment(date).format('MMM Do Y'),
    },
  });

describe('FormInsights.vue', () => {
  const FormInsightsProps = {
    form: {
      id: 10725,
      uuid: '9dbbe1d6-7df6-4fda-83b1-855bc252662f',
      legacy: false,
      waiver: false,
      account_id: 2868,
      contact_list_id: null,
      name: 'md test',
      email: null,
      fields:
        '[{"order":1,"id":"first_name","label":"First Name","include":true,"type":"text","required":true},{"order":2,"id":"last_name","label":"Last Name","include":true,"type":"text","required":true},{"order":3,"id":"email","label":"Email Address","include":true,"type":"email","required":true},{"order":4,"id":"phone","label":"Phone Number","include":true,"type":"tel","required":false},{"order":5,"id":"password","label":"Password","include":false,"type":"password","required":false},{"order":6,"id":"address_1","label":"Address 1","include":true,"type":"text","required":false},{"order":7,"id":"address_2","label":"Address 2","include":true,"type":"text","required":false},{"order":8,"id":"city","label":"City","include":true,"type":"text","required":false},{"order":9,"id":"state","label":"State","include":true,"type":"text","required":false},{"order":10,"id":"zipcode","label":"Zipcode \\/ Postal Code","include":true,"type":"text","required":false},{"order":11,"id":"country","label":"Country","include":true,"type":"dropdown","required":false},{"order":12,"id":"birthday","label":"Birthday","include":false,"type":"birthday","required":false},{"order":13,"id":"emg_email","label":"Emergency Contact Email","include":false,"type":"email","required":false},{"order":14,"id":"emg_name","label":"Emergency Contact Name","include":false,"type":"text","required":false},{"order":15,"id":"emg_phone","label":"Emergency Contact Phone","include":false,"type":"tel","required":false},{"order":16,"id":"emg_relationship","label":"Emergency Contact Relationship","include":false,"type":"text","required":false},{"order":17,"id":"referral_source","label":"Referral Source","include":false,"type":"text","required":false}]',
    },
    all_time: null,
    answers: [
      {
        created_at: '2021-06-17 18:36:39',
        contact: {
          uuid: '10e25df2-8640-4285-8b95-54449037fbe3',
          email: 'allaa.khayat@brandbot.com',
          fullname: 'Allaa Khayat',
          zipcode: null,
          city: null,
          country: null,
        },
      },
      {
        created_at: '2021-06-17 18:36:30',
        contact: {
          uuid: '4028fac2-9b8b-4e23-bb69-09792223bf7c',
          email: 'tauren@brandbot.com',
          fullname: 'Tauren Kristich X',
          zipcode: null,
          city: null,
          country: 'US',
        },
      },
    ],
    custom_fields: [],
    exportLoading: false,
    loading: false,
  };
  it('Renders properly from default state', async () => {
    const wrapper = mount(FormInsights, {
      ...formInsightsMocks(),
      propsData: FormInsightsProps,
    });
    await wrapper.setData({
      answers: [
        {
          created_at: '2021-06-17 18:36:39',
          contact: {
            uuid: '10e25df2-8640-4285-8b95-54449037fbe3',
            email: 'allaa.khayat@brandbot.com',
            fullname: 'Allaa Khayat',
            zipcode: null,
            city: null,
            country: null,
          },
        },
        {
          created_at: '2021-06-17 18:36:30',
          contact: {
            uuid: '4028fac2-9b8b-4e23-bb69-09792223bf7c',
            email: 'tauren@brandbot.com',
            fullname: 'Tauren Kristich X',
            zipcode: null,
            city: null,
            country: 'US',
          },
        },
      ],
    });
    expect(wrapper.find('[data-test-main-header]').text()).toContain(
      'Form Insights'
    );
    expect(wrapper.find('[data-test-export-button]').text()).toContain(
      'Export to CSV'
    );
    expect(wrapper.find('[data-test-stat-number]').text()).toBe('2');
    expect(wrapper.find('[data-test-all-time]').text()).toBe('All Time');

    expect(wrapper.findAll('.cell').at(2).text()).toBe('Jun 17th 2021');
    expect(wrapper.findAll('.cell').at(3).text()).toBe('Allaa Khayat');
    expect(wrapper.findAll('.cell').at(4).text()).toBe('Jun 17th 2021');

    expect(wrapper.findAll('.cell').at(5).text()).toBe('Tauren Kristich X');
  });
  it('Renders properly from with no contacts', async () => {
    const wrapper = mount(FormInsights, {
      ...createDefaultMocks({}, {
        $filters: {
          prettyNumber: (number) => numeral(number).format('0,0[.]00'),
        },
      }),
      propsData: FormInsightsProps,
    });
    expect(wrapper.find('[data-test-no-answer]').text()).toBe(
      'No data has been collected yet'
    );
  });

  it('disables export button when form is archived', async () => {
    const archivedFormProps = {
      form: {
        ...FormInsightsProps.form,
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
    };

    const wrapper = mount(FormInsights, {
      ...formInsightsMocks(),
      propsData: archivedFormProps,
    });

    const exportButton = wrapper.find('[data-test-export-button]');
    expect(exportButton.attributes('disabled')).toBeDefined();
  });

  it('returns true for isDisabled computed when form is archived', async () => {
    const archivedFormProps = {
      form: {
        ...FormInsightsProps.form,
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
    };

    const wrapper = mount(FormInsights, {
      ...formInsightsMocks(),
      propsData: archivedFormProps,
    });

    expect(wrapper.vm.isDisabled).toBe(true);
  });
});
