<template>
  <div
    class="bb-container marketing-calendar"
    style="display: block; padding-bottom: 1rem"
  >
    <div class="nav-subheader button-only">
      <div class="nav-inner">Your Calendar</div>
      <div class="dropdown">
        <ApolloButton
          v-show="tab === 'emails'"
          variant="primary"
          size="md"
          data-test-create-email-button
          @click="openScheduledEmail"
        >
          Create Email
        </ApolloButton>
        <DropdownButton
          v-show="tab !== 'emails'"
          label="Create New"
          :onClick="onDropdownClick"
          variant="primary"
          size="md"
          :dropdownValues="dropdownValues"
          data-test-create-button
        />
      </div>
    </div>
    <div>
      <div class="main-item-list">
        <ApolloTabs :model-value="tabsModelValue" @change="onTabChange">
          <ApolloTab target="calendar">Calendar</ApolloTab>
          <ApolloTab target="emails">Emails</ApolloTab>
        </ApolloTabs>
        <div class="main-item-list-inner">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import DropdownButton from '@/components/lib/DropdownButton.vue';
import {
  emitOpenPhoneSidebar,
  emitOpenScheduledEmail,
  emitOpenTaskSidebar,
  getMarketingCalendarCreateOptions,
  installMarketingCalendarShellRouteCleanup,
} from '@/utils/marketingCalendarEvents';
import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import { computed, ref } from 'vue';
import { useStore } from 'vuex';

const route = useRoute();
const router = useRouter();
const store = useStore();

installMarketingCalendarShellRouteCleanup(router);

const tab = computed(() => tabForPath(route.path));
const isNavigating = ref(false);
const navigatingToTab = ref(null);
const navigationGeneration = ref(0);
const pendingNavigationRevert = ref(null);
const lastStartedNavigationGeneration = ref(0);

const tabsModelValue = computed(() => {
  if (isNavigating.value && navigatingToTab.value) {
    return navigatingToTab.value;
  }

  return tab.value;
});

function tabForPath(path) {
  return path.includes('/calendar/list') ? 'emails' : 'calendar';
}

const dropdownValues = computed(() =>
  getMarketingCalendarCreateOptions(store.getters.contextAccount)
);

async function replaceTab(tabName) {
  if (tabName === 'emails') {
    await router.replace({
      path: '/calendar/list',
      query: { type: 'emails' },
    });
    return;
  }

  await router.replace('/calendar');
}

async function onTabChange(newTab) {
  const currentTab = tabForPath(route.path);

  if (isNavigating.value) {
    if (newTab === currentTab) {
      pendingNavigationRevert.value = {
        generation: navigationGeneration.value,
        stayTab: currentTab,
      };
      navigationGeneration.value++;
      isNavigating.value = false;
      navigatingToTab.value = null;
      return;
    }

    if (newTab === navigatingToTab.value) {
      return;
    }

    pendingNavigationRevert.value = null;
    navigationGeneration.value++;
    isNavigating.value = false;
    navigatingToTab.value = null;
  } else if (newTab === currentTab) {
    return;
  }

  const generation = navigationGeneration.value;
  lastStartedNavigationGeneration.value = generation;
  pendingNavigationRevert.value = null;
  isNavigating.value = true;
  navigatingToTab.value = newTab;

  try {
    await replaceTab(newTab);
  } catch {
    // Keep route-derived tab/actions; tabsModelValue resets in finally.
  } finally {
    if (generation !== navigationGeneration.value) {
      const revert = pendingNavigationRevert.value;

      if (
        revert?.generation === generation &&
        lastStartedNavigationGeneration.value <= generation
      ) {
        const routeTab = tabForPath(route.path);

        if (routeTab !== revert.stayTab) {
          await replaceTab(revert.stayTab);
        }

        pendingNavigationRevert.value = null;
      }
    } else {
      pendingNavigationRevert.value = null;
      isNavigating.value = false;
      navigatingToTab.value = null;
    }
  }
}

function openScheduledEmail() {
  emitOpenScheduledEmail(false);
}

function onDropdownClick(item) {
  switch (item.value) {
    case 'scheduled_email':
      emitOpenScheduledEmail(false);
      break;
    case 'scheduled_task':
      emitOpenTaskSidebar(null);
      break;
    case 'scheduled_phone_call':
      emitOpenPhoneSidebar(null);
      break;
    case 'scheduled_corporate_email':
      emitOpenScheduledEmail(true);
      break;
    default:
      break;
  }
}
</script>

<style lang="scss">
@import '@/assets/styles/calendar.scss';
</style>
