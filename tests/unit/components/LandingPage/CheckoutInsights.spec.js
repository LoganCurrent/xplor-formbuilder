import { mount } from '@vue/test-utils';
import CheckoutInsights from '@/components/CheckoutFlows/CheckoutInsights.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import numeral from 'numeral';
import moment from 'moment';
describe('CheckoutInsights.vue', () => {
  const CheckoutInsightsProps = {
    checkoutflow: {
      id: 39605,
      uuid: '6c9cf8d1-7a58-4030-b071-fad580d57638',
      account_id: 2868,
      contact_list_id: 1271772,
      name: "Mark's Special",
    },
  };
  it('Renders properly from default state', async () => {
    const mocksOpts = createDefaultMocks(
      {},
      {
        $filters: {
          prettyCurrency: (number) => numeral(number).format('0,0[.]00'),
          prettyNumber: (number) => numeral(number).format('0,0[.]00'),
          humanDateTime: (date) => moment(date).format('MMM Do Y'),
        },
      }
    );
    const wrapper = mount(CheckoutInsights, {
      ...mocksOpts,
      propsData: CheckoutInsightsProps,
    });

    await nextTick();

    await wrapper.setData({
      exportLoading: false,
      loading: false,
      tableData: {
        data: [
          {
            uuid: 'fbd47aac-bd39-4976-99bd-25345ae9f955',
            email: 'luca@marianatek.com',
            first_name: 'Luca',
            last_name: 'Rizzi',
            created_at: '2024-12-10 18:55:08',
          },
          {
            uuid: '0032494f-b671-11ef-9e33-0e8da40da091',
            email: 'clemenza@xplor.com',
            first_name: 'Pete',
            last_name: 'Clemenza',
            created_at: '2024-12-09 21:05:51',
          },
        ],
        total: 100,
        per_page: 25,
      },
    });
    await nextTick();

    expect(wrapper.find('[data-test-main-header]').text()).toContain(
      'Checkout Insights'
    );
    expect(wrapper.find('[data-test-export-button]').text()).toContain(
      'Export to CSV'
    );
    expect(wrapper.vm.tableData.data).toBeDefined();
    expect(wrapper.vm.tableData.data.length).toBe(2);
  });
});
