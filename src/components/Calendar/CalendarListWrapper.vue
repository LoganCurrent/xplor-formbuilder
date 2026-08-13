<template>
  <div v-if="!redirected">
    <MarketingCalendarShell
      v-if="$store.getters.featureFlags.useBridgeHub"
      data-testid="marketing-calendar-shell"
    >
      <CalendarList shellless data-testid="calendar-list" />
    </MarketingCalendarShell>
    <CalendarList v-else data-testid="calendar-list" />
  </div>
</template>

<script setup>
import MarketingCalendarShell from '@/components/Calendar/MarketingCalendarShell.vue';
import AsyncLoadingFallback from '@/components/Global/AsyncLoadingFallback.vue';
import { useCalendarListRedirect } from '@/utils/useCalendarListRedirect';
import { defineAsyncComponent } from 'vue';

const { redirected } = useCalendarListRedirect();

const CalendarList = defineAsyncComponent({
  loader: () => import('./CalendarList.vue'),
  loadingComponent: AsyncLoadingFallback,
});
</script>
