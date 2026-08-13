<template>
  <div
    v-if="isVisible"
    class="inbox-realtime-status-chip"
    :class="chipClass"
    data-testid="inbox-realtime-status-chip"
    role="status"
    aria-live="polite"
  >
    {{ label }}
  </div>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue';
import { REALTIME_STATUS_SHOW_LIVE } from '@/utils/inbox-realtime/inboxRealtimeConstants';
import { REALTIME_STATUS_LIVE_VISIBLE_MS } from '@/utils/inbox-realtime/useInboxRealtimeState';

const props = defineProps({
  status: {
    type: String,
    required: true,
    validator: (value) => ['live', 'reconnecting', 'hidden'].includes(value),
  },
});

/** Local hide for the brief "Live" flash (plan §3 show-then-fade). */
const isLiveExpired = ref(false);
/** @type {ReturnType<typeof setTimeout>|null} */
let liveHideTimer = null;

function clearLiveHideTimer() {
  if (liveHideTimer != null) {
    clearTimeout(liveHideTimer);
    liveHideTimer = null;
  }
}

watch(
  () => props.status,
  (status) => {
    clearLiveHideTimer();
    isLiveExpired.value = false;

    if (status === 'live' && REALTIME_STATUS_SHOW_LIVE) {
      liveHideTimer = setTimeout(() => {
        liveHideTimer = null;
        isLiveExpired.value = true;
      }, REALTIME_STATUS_LIVE_VISIBLE_MS);
    }
  },
  { immediate: true }
);

onUnmounted(clearLiveHideTimer);

const isVisible = computed(() => {
  if (props.status === 'reconnecting') return true;
  if (
    props.status === 'live' &&
    REALTIME_STATUS_SHOW_LIVE &&
    !isLiveExpired.value
  ) {
    return true;
  }
  return false;
});

const label = computed(() => {
  if (props.status === 'reconnecting') return 'Reconnecting…';
  if (props.status === 'live') return 'Live';
  return '';
});

const chipClass = computed(() => ({
  'inbox-realtime-status-chip--live': props.status === 'live',
  'inbox-realtime-status-chip--reconnecting': props.status === 'reconnecting',
}));
</script>

<style scoped>
.inbox-realtime-status-chip {
  display: inline-flex;
  align-items: center;
  align-self: center;
  flex-shrink: 0;
  padding: 0.125rem 0.5rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.01em;
  pointer-events: none;
  user-select: none;
}

.inbox-realtime-status-chip--live {
  color: var(--xpl-color-green-300, #1f8a4c);
  background-color: rgba(31, 138, 76, 0.1);
}

.inbox-realtime-status-chip--reconnecting {
  color: var(--xpl-color-text-warning-lm, #a15c00);
  background-color: rgba(161, 92, 0, 0.1);
}
</style>
