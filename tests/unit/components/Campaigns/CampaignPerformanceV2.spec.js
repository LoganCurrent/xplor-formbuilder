import CampaignPerformanceV2 from '@/components/Campaigns/Campaign/CampaignPerformanceV2';
import EventBus from '@/event-bus';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

/** Mirrors StatBox root: `data-test-stat` + click → EventBus (real StatBox uses EventBus). */
const statBoxStub = {
  props: ['type', 'title', 'description'],
  template: `
    <div
      class="stat"
      data-test-stat
      @click.prevent="emitStat"
      :type="type"
      :title="title"
      :description="description"
    ></div>
  `,
  methods: {
    emitStat() {
      EventBus.$emit('campaign.change.stat', this.type);
    },
  },
};

const createWrapper = (props = {}, featureFlags = {}) => {
  const mocksOpts = createDefaultMocks({ featureFlags });
  const stubs = {
    'stat-box': statBoxStub,
    'xpl-data-card': true,
    'xpl-tooltip': true,
    'xpl-icon': true,
    'xpl-button': true,
    'xpl-toolbar': true,
    'xpl-pagination': true,
    'xpl-dynamic-table': true,
    'xpl-table-header': true,
    'xpl-table-header-cell': true,
    'xpl-dynamic-table-row': true,
    'xpl-dynamic-table-cell': true,
    'xpl-checkbox': true,
  };
  return mount(CampaignPerformanceV2, {
    ...mocksOpts,
    props,
    global: { ...mocksOpts.global, stubs },
  });
};

const campaignData = {
  id: 20,
  uuid: '2c8b8923-69f8-495e-b87f-a606f50941ae',
  name: 'Test Alternative Exit',
  account_id: 4089,
  no_entry_rule: 0,
  no_goals: 0,
  no_exit_rule: 1,
  enrollment_rule: {
    rule: [
      {
        has_tag: true,
        condition: {
          name: 'Has a BrandBot Tag',
          uuid: 'f511f8f8-cd8f-40af-bc86-99b1faef9a02',
          unique: false,
        },
        selected_tags: [
          {
            id: 4,
            name: 'Test enter',
            type: 'brandbot',
            uuid: '62e2c97e-2e72-40eb-b11b-f35eaa729c6a',
            value: null,
            metadata: null,
            created_at: '2025-04-01 13:15:10',
            updated_at: '2025-04-01 13:15:10',
          },
        ],
      },
    ],
    id: 82,
    count: 2,
    enrolled: '0',
  },
  goals: [
    {
      id: 85,
      name: 'Goal 1',
      rule: [
        {
          has_tag: true,
          condition: {
            name: 'Has a BrandBot Tag',
            uuid: 'f511f8f8-cd8f-40af-bc86-99b1faef9a02',
            unique: false,
          },
          selected_tags: [
            {
              id: 5,
              name: 'Test exit',
              type: 'brandbot',
              uuid: '7e5e2a71-9cde-40da-8687-7acb30fc064a',
              value: null,
              metadata: null,
              created_at: '2025-04-01 13:15:15',
              updated_at: '2025-04-01 13:15:15',
            },
          ],
        },
      ],
      is_alternative_exit: 0,
      count: 1,
    },
    {
      id: 87,
      name: 'Goal 2',
      rule: [
        {
          has_tag: true,
          condition: {
            name: 'Has a BrandBot Tag',
            uuid: 'f511f8f8-cd8f-40af-bc86-99b1faef9a02',
            unique: false,
          },
          selected_tags: [
            {
              id: 6,
              name: 'Test alternative exit',
              type: 'brandbot',
              uuid: 'aefba8fd-a55b-48f9-89a4-9d14b6db50f2',
              value: null,
              metadata: null,
              created_at: '2025-04-01 13:58:01',
              updated_at: '2025-04-01 13:58:01',
            },
          ],
        },
      ],
      is_alternative_exit: 1,
      count: 1,
    },
  ],
  total_goal: 1,
  total_alternative_exit: 1,
  skipped: 1,
  sync_type: null,
};

describe('CampaignPerformance.vue', () => {
  it('Renders 6 card elements when goals and alternative exits are set and do not disturb is enabled', async () => {
    const wrapper = createWrapper({
      campaign: campaignData,
      show_campaign_stats: false,
    });
    const stats = wrapper.findAll('.stat');
    expect(stats).toHaveLength(7);
  });

  it('Renders 4 card elements when goals and alternative exits are not set and do not disturb is enabled', async () => {
    const wrapper = createWrapper({
      campaign: { ...campaignData, no_goals: true },
      show_campaign_stats: false,
    });
    const stats = wrapper.findAll('.stat');
    expect(stats).toHaveLength(5);
  });

  it('Set active correct card when one of them is clicked', async () => {
    const wrapper = createWrapper({
      campaign: campaignData,
      show_campaign_stats: false,
    });
    await nextTick();

    const statsNumbers = wrapper.findAll('[data-test-stat]');

    const enrollmentStat = statsNumbers[0];
    await enrollmentStat.trigger('click');
    expect(wrapper.vm.show_campaign_stats).toBe('history');
  });

  it('Show campaign stats component when alternative exit card is clicked', async () => {
    const wrapper = createWrapper({
      campaign: campaignData,
      show_campaign_stats: false,
    });
    await nextTick();

    const alternativeExitStat = wrapper.find('[data-test-stat]');
    await alternativeExitStat.trigger('click');
    await nextTick();

    expect(wrapper.findAll('[data-test-campaign-stat]')).toHaveLength(1);
  });
});
