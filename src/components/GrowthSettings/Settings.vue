<template>
  <div
    class="setting-container"
    :class="{ 'growth-hub-active': $isGrowthHubActive }"
  >
    <div class="nav-subheader">
      <div class="nav-inner">
        <div>Settings</div>
      </div>
    </div>
    <div class="settings-container">
      <div class="settings-sidebar" :class="['settings-sidebar']">
        <div class="title">Company Settings</div>
        <div class="tabs">
          <div
            :class="['tab', tabs.team ? 'selected' : '']"
            @click="toggleTab('team')"
          >
            Team
          </div>
        </div>

        <div class="title">User Settings</div>
        <div class="tabs">
          <div
            :class="['tab', tabs.profile ? 'selected' : '']"
            @click="toggleTab('profile')"
          >
            User Profile
          </div>
        </div>
      </div>
      <div class="settings-inner" :class="['settings-inner']">
        <TeamSettings v-if="tabs.team" />
        <UserProfile v-if="tabs.profile" />
      </div>
    </div>
  </div>
</template>
<script>
import TeamSettings from './TeamSettings.vue';
import UserProfile from './UserProfile.vue';

export default {
  props: ['tab'],
  components: {
    TeamSettings,
    UserProfile,
  },
  data() {
    return {
      tabs: {
        team: false,
        profile: false,
      },
    };
  },
  created() {
    this.tabs[this.tab] = true;
  },
  watch: {
    $route: 'activateTab',
  },
  methods: {
    activateTab() {
      // eslint-disable-next-line
      for (const tab in this.tabs) {
        this.tabs[tab] = false;
      }
      this.tabs[this.tab] = true;
    },
    async toggleTab(tab) {
      this.$router.push(`/growth-settings/${tab}`);
    },
  },
};
</script>
<style lang="scss" scoped>
.setting-container {
  // yuck! help me!
  &.growth-hub-active {
    margin-top: -3rem;
  }
}
.nav-subheader {
  position: fixed;
  z-index: 10;
}

.settings-container {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 0;
  margin: 0;
  padding-top: 4rem;
}

.settings-sidebar {
  margin-top: 1px;
  height: calc(100% - 116px);
  background-color: #fff;
  width: 16rem;
  min-width: 16rem;
  position: fixed;
  padding: 1.5rem 1.5rem 7rem;
  z-index: 3;
  overflow-y: scroll;
  scrollbar-color: green;
}

.settings-sidebar .title {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.33;
  color: rgb(29, 54, 75);
}

.settings-sidebar .tabs {
  margin-top: 1rem;
  margin-bottom: 1.5rem;
}

.settings-sidebar .tabs .tab {
  padding: 0.5rem 0.375rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(175, 188, 202);
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 150ms ease-in-out;
}

.settings-sidebar .tabs .tab:hover,
.settings-sidebar .tabs .tab.selected {
  background-color: var(--xpl-color-secondary-bg-lm);
  color: rgb(29, 54, 75);
}

.settings-sidebar .tabs .tab:first-child {
  margin-top: 1rem;
}

.settings-sidebar .tabs .tab:last-child {
  margin-bottom: 1rem;
}

.settings-inner {
  width: 100%;
  padding-top: 1.5rem;
  padding-left: calc(17rem + 1.5rem);
  padding-right: 1.5rem;
}
.settings-sidebar::-webkit-scrollbar {
  background-color: white;
}
</style>
