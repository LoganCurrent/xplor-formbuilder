<template>
  <div>
    <span class="metric" v-if="stats && shouldShowMetrics">
      {{ formattedMetric }}
    </span>
    <span v-else class="loading-metrics">--</span>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { inject } from 'vue';
import { EmailMetricsService } from '@/store/email-metrics';
const props = defineProps({
  typeUuid: {
    type: String,
    required: true,
  },
  metricType: {
    type: String,
    default: 'sent',
    validator: (value) =>
      ['sent', 'delivered', 'opened_unique', 'clicked_unique'].includes(value),
  },
  isSent: {
    type: Boolean,
    default: false,
  },
});
// State
const stats = ref(null);
const loading = ref(false);
const hasLoadedData = ref(false);
// Access global filters provided in App.vue
const filters = inject('filters');
// Computed properties
const shouldShowMetrics = computed(() => {
  return props.isSent && stats.value;
});
const formattedMetric = computed(() => {
  if (!stats.value || !shouldShowMetrics.value) return '-';
  // For delivered, show raw number
  if (props.metricType === 'sent' || props.metricType === 'delivered') {
    return filters.prettyNumber(stats.value.delivered);
  }
  // For opens and clicks, show percentage
  if (
    props.metricType === 'opened_unique' ||
    props.metricType === 'clicked_unique'
  ) {
    const value = stats.value[props.metricType];
    if (stats.value.delivered === 0) {
      return '-';
    }
    const percentage = (value / stats.value.delivered) * 100;
    return `${Math.round(percentage)}%`;
  }
  return filters.prettyNumber(stats.value[props.metricType]);
});
// Methods
const fetchStats = async () => {
  if (hasLoadedData.value || !props.isSent || !props.typeUuid) {
    return;
  }
  loading.value = true;
  try {
    // Using the service to get metrics
    stats.value = await EmailMetricsService.getMetrics(props.typeUuid);
    hasLoadedData.value = true;
  } catch (err) {
    console.error('Error fetching email metrics:', err);
  } finally {
    loading.value = false;
  }
};
// Lifecycle hooks
onMounted(() => {
  if (props.isSent) {
    fetchStats();
  }
});
// Watchers
watch([() => props.typeUuid, () => props.isSent], ([newUuid, newIsSent]) => {
  // Reset the load state if the UUID changes
  if (props.typeUuid !== newUuid) {
    hasLoadedData.value = false;
  }
  if (newUuid && newIsSent) {
    fetchStats();
  }
});
</script>

<style lang="scss" scoped>
.metric {
  font-size: 0.95rem;
  color: #4c4f52;
}
.loading-metrics {
  color: #909399;
  font-size: 0.95rem;
}
</style>
