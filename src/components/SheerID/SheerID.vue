<template>
  <div class="bb-container">
    <header class="bb-header">
      <div class="display-small">Sheer ID Integration</div>
    </header>
    <div class="bb-container">
      <aside class="bb-aside" style="width: 15rem">
        <div
          @click.stop="switchTab('programs')"
          :class="['item', tabs.programs ? 'active' : '']"
        >
          Programs
        </div>
        <div
          @click.stop="switchTab('settings')"
          :class="['item', tabs.settings ? 'active' : '']"
        >
          Settings
        </div>
      </aside>
      <main class="bb-main">
        <Programs v-if="tabs.programs" />
        <Settings v-if="tabs.settings" />
      </main>
    </div>
  </div>
</template>
<script>
import Programs from './Programs.vue';
import Settings from './Settings.vue';

export default {
  components: {
    Programs,
    Settings,
  },
  data() {
    return {
      tabs: {
        programs: true,
        settings: false,
      },
    };
  },
  created() {
    if (this.$route.query.tab) {
      for (const tab in this.tabs) {
        if (Object.prototype.hasOwnProperty.call(this.tabs, tab)) {
          this.tabs[tab] = false;
        }
      }
      this.tabs[this.$route.query.tab] = true;
    }
  },
  methods: {
    switchTab(t) {
      Object.keys(this.tabs).forEach((tab) => {
        if (Object.prototype.hasOwnProperty.call(this.tabs, tab)) {
          this.tabs[tab] = false;
        }
      });

      this.tabs[t] = true;
      this.$router.push({ query: { tab: t } });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 100;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding-left: 1.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.bb-main {
  margin-top: 3.75rem;
  height: calc(100vh - 6.75rem);
  padding: 1.875rem 3.75rem;
}

.bb-aside {
  margin-top: 3.75rem;
  height: calc(100vh - 6.75rem);
  padding-top: 2.5rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.bb-aside .item {
  display: flex;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  font-size: 0.875rem;
  color: #2e4457;
  transition: all 150ms ease-in-out;
  border-radius: 6px;
  margin-bottom: 0.375rem;
}

.bb-aside .item:hover,
.bb-aside .item.active {
  cursor: pointer;
  background-color: var(--xpl-color-secondary-bg-lm);
}

.bb-aside .item.active {
  font-weight: 700;
}
</style>
