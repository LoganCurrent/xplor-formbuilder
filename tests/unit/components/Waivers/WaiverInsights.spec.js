import { mount } from '@vue/test-utils';
import numeral from 'numeral';
import moment from 'moment';
import WaiverInsights from '@/components/Waivers/Waiver/WaiverInsights.vue';
import { createDefaultMocks } from 'tests/test-helpers';
describe('WaiverInsights.vue', () => {
  const WaiversInsightsProps = {
    form: {
      id: 10725,
      uuid: '9dbbe1d6-7df6-4fda-83b1-855bc252662f',
      legacy: false,
      waiver: true,
      account_id: 2868,
      contact_list_id: null,
      name: 'md test',
      email: null,
      fields: '',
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
    const wrapper = mount(WaiverInsights, {
      ...createDefaultMocks({}, {
        $filters: {
          prettyNumber: (number) => numeral(number).format('0,0[.]00'),
          humanDate: (date) => moment(date).format('MMM Do Y'),
        },
      }),
      propsData: WaiversInsightsProps,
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
      'Waiver Insights'
    );
    expect(wrapper.find('[data-test-export-button]').text()).toContain(
      'Export to CSV'
    );
    expect(wrapper.findAll('.cell').at(2).text()).toBe('Jun 17th 2021');
    expect(wrapper.findAll('.cell').at(3).text()).toBe('Allaa Khayat');
    expect(wrapper.findAll('.cell').at(4).text()).toBe('Jun 17th 2021');

    expect(wrapper.findAll('.cell').at(5).text()).toBe('Tauren Kristich X');
  });
});
