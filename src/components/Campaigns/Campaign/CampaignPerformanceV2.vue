<template>
  <div :class="wrapperClass" class="stats-container" id="stats-container">
    <div class="title">Insights</div>
    <div :class="{ 'no-margin-bottom': campaign?.sync_type }" class="card">
      <div class="card-body">
        <CardsWrapper :statCount="statCount" containerId="stats-container">
          <StatBox
            :totalNumber="campaign.enrollment_rule.count"
            type="history"
            :currentStat="show_campaign_stats"
            title="All Time Enrollments"
            :isBottomTooltip="statCount > 5"
            description="Contacts entered automation"
            tooltip="Number of contacts that met the entry criteria since starting the automation."
          />
          <StatBox
            :totalNumber="campaign.enrollment_rule.enrolled"
            type="in-campaign"
            :currentStat="show_campaign_stats"
            title="Currently Enrolled"
            :isBottomTooltip="statCount > 5"
            description="Contacts in automation"
            tooltip="Number of contacts that met entry criteria and have not met the any exit criteria."
          />
          <StatBox
            v-if="!campaign.no_goals"
            :totalNumber="campaign.total_goal"
            type="goal"
            :currentStat="show_campaign_stats"
            title="Met Goal"
            :isBottomTooltip="statCount > 5"
            description="Contacts met your goal(s)"
            tooltip="Number of contacts that met goal criteria and exited the automation."
          />
          <StatBox
            v-if="!campaign.no_goals"
            :totalNumber="campaign.total_alternative_exit"
            type="alternative-exit"
            :currentStat="show_campaign_stats"
            :isBottomTooltip="statCount > 5"
            title="Met Alternative Exit Rules"
            description="Contacts exited w/o goal"
            tooltip="Number contacts who exited the automation due to criteria other than the defined goal(s)."
          />
          <StatBox
            :totalNumber="campaign.skipped"
            :isBottomTooltip="statCount > 5"
            type="skip"
            :currentStat="show_campaign_stats"
            title="Skipped"
            description="Contacts were never entered"
            tooltip="Number contacts who met entry criteria when the automation wasn’t active."
          />
          <StatBox
            :totalNumber="campaign.total_permanently_removed"
            type="removed"
            :currentStat="show_campaign_stats"
            title="Removed"
            :isBottomTooltip="statCount > 5"
            description="Removed contacts"
            tooltip="Number of contacts who were removed from automation."
          />
          <StatBox
            :totalNumber="campaign.total_dnd_mode"
            type="dnd"
            :currentStat="show_campaign_stats"
            title="Do Not Disturb"
            description="Contacts in Do Not Disturb"
            :isBottomTooltip="statCount > 5"
            tooltip="Number of contacts that are in Do Not Disturb mode."
          />
        </CardsWrapper>
        <CampaignStat
          data-test-campaign-stat
          v-if="show_campaign_stats"
          :stat="show_campaign_stats"
          :campaign="campaign"
        />
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import CampaignStat from './CampaignStat.vue';
import StatBox from './Stats/StatBox.vue';
import CardsWrapper from './Shared/CardsWrapper.vue';

export default {
  props: ['campaign', 'wrapperClass'],
  components: {
    CampaignStat,
    StatBox,
    CardsWrapper,
  },
  data() {
    return {
      show_campaign_stats: false,
    };
  },
  computed: {
    statCount() {
      let count = 3; // Base count includes Skipped stat

      if (!this.campaign?.no_goals) count += 2;

      count += 2;
      return count;
    },
  },
  mounted() {
    EventBus.$on('campaign.stats.close', () => {
      this.show_campaign_stats = false;
    });
    EventBus.$on('campaign.change.stat', (type) => {
      this.showStat(type);
    });
  },
  beforeUnmount() {
    EventBus.$off('campaign.stats.close');
    EventBus.$off('campaign.change.stat');
  },
  methods: {
    showStat(stat) {
      if (this.show_campaign_stats !== stat) {
        this.show_campaign_stats = stat;
      } else {
        this.show_campaign_stats = false;
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.stats-container {
  background-color: white;
  padding: 0px 32px 5px 32px;
  .title {
    font-weight: 600;
    font-size: 20px;
    color: black;
  }
}
.card {
  margin-bottom: 1rem;
  border: none;
  margin-top: 10px;
}

.card-body {
  padding: 0;
}

.no-margin-bottom {
  margin-bottom: 0 !important;
}
</style>
