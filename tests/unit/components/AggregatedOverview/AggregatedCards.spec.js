import { shallowMount } from '@vue/test-utils';
import AggregatedCards from '@/components/Campaigns/Campaign/AggregatedOverview/AggregatedCards.vue';
import StatBox from '@/components/Campaigns/Campaign/Stats/StatBox.vue';
import { nextTick } from 'vue';

describe('AggregatedCards.vue', () => {
  let wrapper;

  const StatBoxStub = {
    name: 'StatBox',
    props: [
      'totalNumber',
      'type',
      'currentStat',
      'title',
      'description',
      'tooltip',
    ],
    template: '<div class="stat-box-stub" v-bind="$attrs" />',
  };

  const CardsWrapperStub = {
    template: '<div data-test-cards-wrapper><slot /></div>',
  };

  const defaultPropsData = {
    aggregatedStats: {
      totals: {
        all_time_enrollments: 100,
        in_campaign: 25,
        total_goal: 50,
        total_alternative_exit: 25,
        skipped: 0,
      },
    },
  };

  const stubs = {
    StatBox: StatBoxStub,
    CardsWrapper: CardsWrapperStub,
  };

  const createWrapper = (propsData = {}) => {
    return shallowMount(AggregatedCards, {
      stubs, // Vue 2
      global: { stubs }, // Vue 3
      propsData: { ...defaultPropsData, ...propsData },
    });
  };

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders six StatBox components', () => {
    wrapper = createWrapper();
    const statBoxes = wrapper.findAllComponents(StatBox);
    expect(statBoxes.length).toBe(6);
  });

  describe('tooltip content', () => {
    beforeEach(() => {
      wrapper = createWrapper();
    });

    it('passes correct tooltip for All Time Enrollments StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const allTimeEnrollmentsBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'history')
        .at(0);

      expect(allTimeEnrollmentsBox.props('tooltip')).toBe(
        'Number of contacts who have entered the automation since it started. If the automation has been synced, this will include the aggregated number for all child accounts'
      );
    });

    it('passes correct tooltip for Currently Enrolled StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const currentlyEnrolledBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'in-campaign')
        .at(0);

      expect(currentlyEnrolledBox.props('tooltip')).toBe(
        'Number of contacts who have not exited and are receiving programmed messages, tasks and tags. If the automation has been synced, this will include the aggregated number for all child accounts'
      );
    });

    it('passes correct tooltip for Met Goal StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const metGoalBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'goal')
        .at(0);

      expect(metGoalBox.props('tooltip')).toBe(
        'Number of contacts who have met goal criteria and exited the automation. If the automation has been synced, this will include the aggregated number for all child accounts'
      );
    });

    it('passes correct tooltip for Met Alternative Exit Rules StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const alternativeExitBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'alternative-exit')
        .at(0);

      expect(alternativeExitBox.props('tooltip')).toBe(
        "Number of contacts who exited the automation but didn't achieve goal criteria. If the automation has been synced, this will include the aggregated number for all child accounts"
      );
    });
  });

  describe('StatBox props validation', () => {
    beforeEach(() => {
      wrapper = createWrapper();
    });

    it('passes correct props to All Time Enrollments StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const allTimeEnrollmentsBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'history')
        .at(0);

      expect(allTimeEnrollmentsBox.props()).toEqual({
        totalNumber: 100,
        type: 'history',
        title: 'All Time Enrollments',
        description: 'Contacts entered automation',
        tooltip:
          'Number of contacts who have entered the automation since it started. If the automation has been synced, this will include the aggregated number for all child accounts',
        currentStat: undefined,
      });
    });

    it('passes correct props to Currently Enrolled StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const currentlyEnrolledBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'in-campaign')
        .at(0);

      expect(currentlyEnrolledBox.props()).toEqual({
        totalNumber: 25,
        type: 'in-campaign',
        title: 'Currently Enrolled',
        description: 'Contacts in automation',
        tooltip:
          'Number of contacts who have not exited and are receiving programmed messages, tasks and tags. If the automation has been synced, this will include the aggregated number for all child accounts',
        currentStat: undefined,
      });
    });

    it('passes correct props to Met Goal StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const metGoalBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'goal')
        .at(0);

      expect(metGoalBox.props()).toEqual({
        totalNumber: 50,
        type: 'goal',
        title: 'Met Goal',
        description: 'Contacts met your goal(s)',
        tooltip:
          'Number of contacts who have met goal criteria and exited the automation. If the automation has been synced, this will include the aggregated number for all child accounts',
        currentStat: undefined,
      });
    });

    it('passes correct props to Met Alternative Exit Rules StatBox', () => {
      const statBoxes = wrapper.findAllComponents(StatBox);
      const alternativeExitBox = statBoxes
        .filter((statBox) => statBox.props('type') === 'alternative-exit')
        .at(0);

      expect(alternativeExitBox.props()).toEqual({
        totalNumber: 25,
        type: 'alternative-exit',
        title: 'Met Alternative Exit Rules',
        description: 'Contacts exited w/o goal',
        tooltip:
          "Number of contacts who exited the automation but didn't achieve goal criteria. If the automation has been synced, this will include the aggregated number for all child accounts",
        currentStat: undefined,
      });
    });

    it('renders cards wrapper', () => {
      expect(wrapper.find('[data-test-cards-wrapper]').exists()).toBe(true);
    });

    it('renders removed count box when ff is on', async () => {
      await nextTick();

      const removedBox = wrapper.find('[data-test-total-removed]');
      expect(removedBox.exists()).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('displays "-" when stat values are missing or 0', () => {
      const wrapperWithEmptyStats = createWrapper({
        aggregatedStats: { totals: {} },
      });

      const statBoxes = wrapperWithEmptyStats.findAllComponents(StatBox);
      const statBoxArray = Array.from(statBoxes);

      statBoxArray.forEach((statBox) => {
        expect([undefined, '-']).toContain(statBox.props('totalNumber'));
      });

      wrapperWithEmptyStats.unmount();
    });
  });
});
