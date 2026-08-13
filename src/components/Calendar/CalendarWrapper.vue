<template>
  <MarketingCalendarShell
    v-if="store.getters.featureFlags.useBridgeHub"
    data-testid="marketing-calendar-shell"
  >
    <Calendar shellless data-testid="calendar" />
  </MarketingCalendarShell>
  <Calendar v-else v-bind="$attrs" data-testid="calendar" />
</template>

<script setup>
import Calendar from '@/components/Calendar/Calendar.vue';
import MarketingCalendarShell from '@/components/Calendar/MarketingCalendarShell.vue';
import store from '@/store';
</script>
