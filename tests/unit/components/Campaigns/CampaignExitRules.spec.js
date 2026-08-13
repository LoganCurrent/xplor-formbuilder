import { mount } from '@vue/test-utils';
import CampaignExitRules from '@/components/Campaigns/Campaign/CampaignExitRules.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

const mountOptions = {
  stubs: ['router-view'],
  ...createDefaultMocks(),
  propsData: {
    title: 'Other Exit',
  },
};

let wrapper;

const mockedExitRules = [
  {
    id: 49,
    name: 'Alternative Exit 2 test',
    rule: [
      {
        condition: {
          name: 'Number of Visits',
          uuid: '6696ed9d-bacc-445e-a8fa-0866201ad53f',
          unique: false,
        },
        class_names: [],
        class_times: [],
        first_bound: 1,
        second_bound: 2,
        credit_options: [],
        visit_statuses: [],
        visit_locations: [],
        all_first_visits: true,
        count_comparison: 'atLeast',
        class_instructors: [],
        class_name_option: 'any',
        class_time_option: 'any',
        first_visit_value: 1,
        membership_options: [],
        visit_status_option: 'any',
        class_name_exclusion: 'any',
        class_time_exclusion: 'any',
        credit_types_checked: false,
        payment_option_option: 'any',
        visit_location_option: 'any',
        first_visit_comparison: 'withinTheNext',
        visit_status_exclusion: 'any',
        class_instructor_option: 'any',
        credit_option_exclusion: 'any',
        membership_types_checked: false,
        visit_location_exclusion: 'any',
        class_instructor_exclusion: 'any',
        membership_option_exclusion: 'any',
      },
    ],
    created_at: '2025-02-25 11:48:37',
    updated_at: '2025-02-27 12:16:08',
    deleted_at: null,
    type: 'alternative-exit',
    count: 0,
    drawer: true,
  },
  {
    id: 87,
    name: 'Alternative Exit 3',
    rule: [
      {
        option: 'any',
        condition: {
          name: 'Milestone Visits',
          uuid: '5005b33e-6ea6-45fc-affd-4b2f184efebf',
          unique: true,
        },
        exclusion: 'any',
        locations: [],
        comparison: 'atLeast',
        first_bound: 1,
        home_option: 'any',
        second_bound: 2,
        home_exclusion: 'any',
        home_locations: [],
      },
    ],
    created_at: '2025-02-26 14:10:24',
    updated_at: '2025-02-26 14:10:57',
    deleted_at: null,
    type: 'alternative-exit',
    count: 20,
    drawer: false,
  },
  {
    id: 52,
    name: 'Alternative Exit 3 test',
    rule: null,
    created_at: '2025-02-25 11:48:37',
    updated_at: '2025-02-27 12:16:08',
    deleted_at: null,
    type: 'alternative-exit',
    count: 0,
    drawer: true,
  },
];

const TestWrapper = {
  components: { CampaignExitRules },
  template: `
    <CampaignExitRules
      :noRules="noRules"
      :exitRules="exitRules"
      :noExitRules="noExitRules"
      :emptyRuleText="emptyRuleText"
      :title="title"
      @toggle-drawer="handleToggleDrawer"
    />
  `,
  data: () => ({
    noRules: false,
    exitRules: [...mockedExitRules],
    noExitRules: '',
    emptyRuleText: '',
    title: 'Other Exit',
  }),
  methods: {
    handleToggleDrawer(updatedGoal) {
      this.exitRules = this.exitRules.map((g) =>
        g.id === updatedGoal.id ? { ...g, drawer: updatedGoal.drawer } : g
      );
    },
  },
};

describe('CampaignExitRules.vue', () => {
  beforeEach(() => {
    wrapper = mount(CampaignExitRules, mountOptions);
  });

  it('should render correct title', async () => {
    const title = wrapper.find('.heading');
    expect(title.exists()).toBe(true);
    expect(title.text()).toBe('Other Exit');
  });

  it('should render noRules text when noRules is true', async () => {
    wrapper.setProps({
      noRules: true,
      noExitRules: 'No rules',
    });
    await nextTick();

    const noRules = wrapper.find('[data-test-no-rules]');
    expect(noRules.exists()).toBe(true);
    expect(noRules.text()).toBe('No rules');
  });

  it('should render goal list when noRules are false', async () => {
    wrapper.setProps({
      noRules: false,
      exitRules: mockedExitRules,
    });
    await nextTick();

    const goalsWrapper = wrapper.find('.conditions-goals');
    expect(goalsWrapper.exists()).toBe(true);

    const goals = wrapper.findAll('[data-test-goal]');
    expect(goals.length).toBe(3);
  });

  it('should render empty rule text when rule is empty', async () => {
    wrapper.setProps({
      noRules: false,
      exitRules: mockedExitRules,
      emptyRuleText: 'Rule is empty',
    });
    await nextTick();

    const empty = wrapper.find('.empty');
    expect(empty.exists()).toBe(true);
    expect(empty.text()).toBe('Rule is empty');
  });

  it('should render contacts count that reached the goal', async () => {
    wrapper.setProps({
      noRules: false,
      exitRules: mockedExitRules,
    });
    await nextTick();

    const contactsCount = wrapper.find('[data-test-contacts-count]');
    expect(contactsCount.exists()).toBe(true);
    expect(contactsCount.text()).toBe('20 Contacts');
  });

  it('should switch chevron from down to up when a collapsed goal drawer is expanded', async () => {
    const testWrapper = mount(TestWrapper, mountOptions);
    await nextTick();

    const exitRulesComponent = testWrapper.findComponent(CampaignExitRules);
    const secondGoalRow = exitRulesComponent.findAll('.conditions-goals').at(1);
    const arrowIcon = secondGoalRow.find('[data-test-arrow-down]');
    expect(arrowIcon.attributes('icon')).toBe('chevron-down');

    await arrowIcon.trigger('click');
    await nextTick();

    expect(
      secondGoalRow.find('[data-test-arrow-down]').attributes('icon')
    ).toBe('chevron-up');
  });
});
