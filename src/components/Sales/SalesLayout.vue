<template>
  <div>
    <div class="bb-container">
      <header class="bb-header" v-if="!$isGrowthHubActive">
        <div class="display-medium">Sales & Follow-Up Management</div>
      </header>
      <main v-if="useBridgeHub" class="bb-main">
        <router-view></router-view>
      </main>
      <div v-else class="bb-container inner">
        <aside class="bb-aside">
          <div
            :class="['item', $route.name === 'sales-tasks' ? 'active' : '']"
            @click="$router.push({ path: '/sales/tasks' })"
          >
            Task List
          </div>
          <div
            v-if="!$store.getters.featureFlags.hideReportingSection"
            :class="['item', $route.name === 'sales-insights' ? 'active' : '']"
            @click="$router.push({ path: '/sales/insights' })"
          >
            Insights
          </div>
        </aside>
        <main class="bb-main">
          <router-view></router-view>
        </main>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SalesLayout',
  computed: {
    useBridgeHub() {
      return this.$store.getters.featureFlags.useBridgeHub;
    },
  },
};
</script>

<style lang="scss" scoped>
.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 10;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding-left: 1.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  background-color: #fff;

  .display-medium {
    font-size: 24px;
    line-height: 32px;
    font-weight: 600;
    color: #272431;
  }
}

.bb-main {
  margin-top: 3.75rem;

  #app.growth-hub-active & {
    margin-top: 0;
  }

  height: calc(100vh - 6.75rem);
}

.bb-aside {
  margin-top: 3.75rem;
  width: 17rem;
  padding-top: 1rem;

  #app.growth-hub-active & {
    margin-top: 0;
  }

  height: calc(100vh - 6.75rem);
  background-color: #ffffff;
  border-right: 1px solid #e1e2e8;

  .item {
    display: block;
    padding-left: 1rem;
    padding-right: 1rem;
    padding-top: 0.375rem;
    padding-bottom: 0.375rem;
    font-size: 0.875rem;
    transition: all 0.2s ease;
    cursor: pointer;
    color: #2e4457;

    &:hover {
      background: rgba(124, 77, 255, 0.04);
    }

    &.active {
      background: #f0e9fe;
      font-weight: 700;

      &:hover {
        background: #f0e9fe;
      }
    }
  }
}

.bb-container.inner {
  display: flex;
}
</style>
