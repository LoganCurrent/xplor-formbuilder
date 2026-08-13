<template>
  <div class="dashboard">
    <div v-if="!$store.getters.isHQ">
      <WidgetsCarousel />
    </div>
    <div v-else>
      <Snapshots />
    </div>
    <div class="dashboard-wrapper">
      <SegmentGroups :key="$store.getters.isHQ" />
    </div>
  </div>
</template>
<script>
import SegmentGroups from './SegmentGroups/SegmentGroups.vue';
import Snapshots from './Snapshots/Snapshots.vue';
import WidgetsCarousel from './WidgetsCarousel/WidgetsCarousel.vue';

export default {
  components: {
    SegmentGroups,
    WidgetsCarousel,
    Snapshots,
  },
};
</script>
<style lang="scss" scoped>
.dashboard-wrapper {
  padding-left: 2rem;
  padding-right: 2rem;
}

.dashboard {
  padding-top: 2rem;
  padding-bottom: 2rem;
}
</style>
