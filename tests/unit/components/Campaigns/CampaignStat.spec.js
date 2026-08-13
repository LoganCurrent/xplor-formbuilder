import { mount } from '@vue/test-utils';
import CampaignStat from '@/components/Campaigns/Campaign/CampaignStat';
import { createDefaultMocks } from 'tests/test-helpers';
describe('CampaignStat.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });
  it('Renders properly with a skipped stat', async () => {
    const wrapper = mount(CampaignStat, {
      ...mocksOpts,
      propsData: {
        stat: 'skip',
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'ev skipped test 2',
          account_id: 3495,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: '2023-05-24 20:56:10',
          created_at: '2023-05-24 20:12:06',
          updated_at: '2023-05-24 20:56:10',
          deleted_at: null,
          description: null,
          is_archived: 0,
          rule_id: 1156740,
          enrollment_rule: {
            rule: [],
            id: 1156740,
            count: 100,
            enrolled: 32,
          },
          goals: [],
          total_goal: 6,
          skipped: 8,
          sync_type: null,
        },
      },
    });
    expect(wrapper.find('.stats-header').exists()).toBe(true);
  });
});
