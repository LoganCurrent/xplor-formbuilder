<template>
  <div>
    <div class="stats-detail"></div>
    <InStat v-if="stat === 'in-campaign'" :campaign="campaign" />
    <History v-if="stat === 'history'" :campaign="campaign" />
    <Goal v-if="stat === 'goal'" :campaign="campaign" />
    <Goal
      v-if="stat === 'alternative-exit'"
      :campaign="campaign"
      :isAlternativeExit="true"
    />
    <Skipped v-if="stat === 'skip'" :campaign="campaign" />
    <Removed v-if="stat === 'removed'" :campaign="campaign" />
    <DNDMode v-if="stat === 'dnd'" :campaign="campaign" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import DNDMode from './Stats/DNDMode.vue';
import Goal from './Stats/Goal.vue';
import History from './Stats/History.vue';
import InStat from './Stats/InStat.vue';
import Removed from './Stats/Removed.vue';
import Skipped from './Stats/Skipped.vue';

export default {
  props: ['stat', 'campaign'],
  components: {
    InStat,
    History,
    Goal,
    Skipped,
    Removed,
    DNDMode,
  },
  data() {
    return {};
  },
  methods: {
    closeCampaignStat() {
      EventBus.$emit('campaign.stats.close');
    },
  },
};
</script>
<style lang="scss" scoped>
.stats-detail {
  margin-bottom: 3rem;
}
</style>
