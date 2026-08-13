<template>
  <div id="aggregated-stats">
    <CardsWrapper
      :statCount="6"
      containerId="aggregated-stats"
      data-test-cards-wrapper
    >
      <StatBox
        :totalNumber="aggregatedStats?.totals?.all_time_enrollments || '-'"
        type="history"
        title="All Time Enrollments"
        description="Contacts entered automation"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts who have entered the automation since it started. If the automation has been synced, this will include the aggregated number for all child accounts"
      />
      <StatBox
        :totalNumber="aggregatedStats?.totals?.in_campaign || '-'"
        type="in-campaign"
        title="Currently Enrolled"
        description="Contacts in automation"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts who have not exited and are receiving programmed messages, tasks and tags. If the automation has been synced, this will include the aggregated number for all child accounts"
      />
      <StatBox
        :totalNumber="aggregatedStats?.totals?.total_goal || '-'"
        type="goal"
        title="Met Goal"
        description="Contacts met your goal(s)"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts who have met goal criteria and exited the automation. If the automation has been synced, this will include the aggregated number for all child accounts"
      />
      <StatBox
        :totalNumber="aggregatedStats?.totals?.total_alternative_exit || '-'"
        type="alternative-exit"
        title="Met Alternative Exit Rules"
        description="Contacts exited w/o goal"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts who exited the automation but didn't achieve goal criteria. If the automation has been synced, this will include the aggregated number for all child accounts"
      />
      <StatBox
        data-test-total-removed
        :totalNumber="aggregatedStats?.totals?.total_permanently_removed"
        type="removed"
        title="Removed"
        description="Removed contacts"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts who were removed from automation."
      />
      <StatBox
        :totalNumber="aggregatedStats?.totals?.total_dnd_mode"
        type="dnd"
        title="Do Not Disturb"
        description="Contacts in Do Not Disturb"
        :isBottomTooltip="true"
        :disabled="true"
        tooltip="Number of contacts that are in Do Not Disturb mode."
      />
    </CardsWrapper>
  </div>
</template>

<script>
import StatBox from '../Stats/StatBox.vue';
import CardsWrapper from '../Shared/CardsWrapper.vue';

export default {
  name: 'AggregatedCards',
  components: {
    StatBox,
    CardsWrapper,
  },
  props: {
    aggregatedStats: {
      type: Object,
      default: () => ({}),
    },
  },
};
</script>

<style lang="scss" scoped>
.stats {
  display: flex;
  justify-content: center;
}
</style>
