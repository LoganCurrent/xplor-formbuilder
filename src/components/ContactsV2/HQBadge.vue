<template>
  <ApolloBadge v-if="isHQSegment" variant="inactive" className="hq-badge">
    HQ
  </ApolloBadge>
</template>
<script setup>
import { computed } from 'vue';
import store from '@/store';
import ApolloBadge from '@/components/lib/ApolloBadge.vue';

const props = defineProps(['data']);

const isHQSegment = computed(() => {
  if (!props.data) {
    return false;
  }

  let meta;

  try {
    meta = typeof props.data === 'string' ? JSON.parse(props.data) : props.data;
  } catch {
    meta = null;
  }

  return meta && (meta.is_hq_segment || meta.is_hq_tag) && !store.getters.isHQ;
});
</script>
<style>
.hq-badge > div {
  font-weight: 600;
  font-size: 13px;
}
</style>
