<template>
  <div class="kpi-wrapper">
    <div class="wrapper-name">
      <span data-test-snapshot-header>Today's Snapshot</span>
    </div>
    <div class="kpi-container">
      <div
        v-for="kpi in visibleSnapshotKPIs"
        :key="kpi.id"
        :class="['kpi-card', expandedKPI === kpi.id ? 'active' : '']"
        v-loading="isKPILoading(kpi.id)"
      >
        <div class="kpi-name-wrapper">
          <span class="kpi-name">{{ kpi.name }}</span>
          <div
            class="expand-arrow"
            :class="{ expanded: expandedKPI === kpi.id }"
            @click="toggleExpand(kpi.id)"
          >
            <xpl-icon icon="chevron-right" :size="16"></xpl-icon>
          </div>
        </div>
        <span class="kpi-stat">{{ getStatValue(kpi.id) }}</span>
      </div>
      <div
        class="expanded-container"
        v-if="expandedKPI"
        :class="{ show: expandedKPI }"
      >
        <component
          :is="getDetailComponent(expandedKPI)"
          :kpi-id="expandedKPI"
          :stats="getStatProps(expandedKPI)"
        />
      </div>
    </div>
  </div>
</template>
<script>
import ContactsCreatedDetail from './details/ContactsCreatedDetail.vue';
import LandingPagesDetail from './details/LandingPagesDetail.vue';
import AutomationConversionsDetail from './details/AutomationConversionsDetail.vue';
import ActiveHqSyncedAutomationsDetail from './details/ActiveHqSyncedAutomationsDetail.vue';
import {
  getSubaccountsContactsCount,
  getSyncedAutomationsWithChildAccountsCount,
  getChildAccountsDailyAutomationConversionsTotalSum,
  getChildAccountsTotalDailyLandingPageSales,
} from '@/api';

export default {
  components: {
    ContactsCreatedDetail,
    LandingPagesDetail,
    AutomationConversionsDetail,
    ActiveHqSyncedAutomationsDetail,
  },
  data() {
    return {
      snapshotKPIs: [
        {
          id: 'contacts-created',
          name: 'Contacts Created',
          shown: true,
        },
        {
          id: 'landing-pages',
          name: 'Landing Page Sales',
          shown: true,
        },
        {
          id: 'automation-conversions',
          name: 'Automation Conversions',
          shown: true,
        },
        {
          id: 'active-hq-synced-automations',
          name: 'Active HQ-Synced Automations',
          shown: true,
        },
      ],
      landingNum: 0,
      automationsNum: 0,
      activeHQsyncAutomationsNum: 0,
      contactsNum: 0,
      automationConversionsNum: 0,
      expandedKPI: null,
      contactsCountLoading: false,
      contactsCountStats: null,
      contactsLoading: false,
      landingPagesLoading: false,
      landingPagesStats: null,
      automationConversionsLoading: false,
      automationConversionsStats: null,
      activeSyncedAutomationsLoading: false,
      activeSyncedAutomationsStats: null,
    };
  },
  computed: {
    visibleSnapshotKPIs() {
      return this.snapshotKPIs.filter((kpi) => kpi?.shown);
    },
  },
  created() {
    this.fetchContactsCount();
    this.fetchActiveSyncedAutomationsCount();
    this.fetchAutomationConversionsCount();
    this.fetchLandingPagesSalesCount();
  },
  methods: {
    getStatValue(id) {
      switch (id) {
        case 'contacts-created':
          return this.contactsNum;
        case 'landing-pages':
          return this.landingNum > 0
            ? this.$filters.prettyCurrency(this.landingNum)
            : '-';
        case 'automation-conversions':
          return this.automationConversionsNum;
        case 'active-hq-synced-automations':
          return this.activeHQsyncAutomationsNum;
        default:
          return '-';
      }
    },
    isKPILoading(id) {
      switch (id) {
        case 'contacts-created':
          return this.contactsLoading;
        case 'landing-pages':
          return this.landingPagesLoading;
        case 'automation-conversions':
          return this.automationConversionsLoading;
        case 'active-hq-synced-automations':
          return this.activeSyncedAutomationsLoading;
        default:
          return false;
      }
    },
    toggleExpand(id) {
      this.expandedKPI = this.expandedKPI === id ? null : id;
    },
    getDetailComponent(id) {
      switch (id) {
        case 'contacts-created':
          return 'ContactsCreatedDetail';
        case 'landing-pages':
          return 'LandingPagesDetail';
        case 'automation-conversions':
          return 'AutomationConversionsDetail';
        case 'active-hq-synced-automations':
          return 'ActiveHqSyncedAutomationsDetail';
        default:
          return null;
      }
    },
    getStatProps(id) {
      switch (id) {
        case 'contacts-created':
          return this.contactsCountStats;
        case 'landing-pages':
          return this.landingPagesStats;
        case 'automation-conversions':
          return this.automationConversionsStats;
        case 'active-hq-synced-automations':
          return this.activeSyncedAutomationsStats;
        default:
          return null;
      }
    },
    async fetchContactsCount() {
      this.contactsLoading = true;

      try {
        const response = await getSubaccountsContactsCount();
        this.contactsNum = response?.data?.total_todays_contacts_count ?? 0;
        this.contactsLoading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.contactsLoading = false;
      }
    },
    async fetchActiveSyncedAutomationsCount() {
      this.activeSyncedAutomationsLoading = true;
      try {
        const response = await getSyncedAutomationsWithChildAccountsCount();
        this.activeHQsyncAutomationsNum =
          response.total_active_synced_campaigns;
        this.activeSyncedAutomationsLoading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.activeSyncedAutomationsLoading = false;
      }
    },
    async fetchLandingPagesSalesCount() {
      this.landingPagesLoading = true;
      try {
        const response = await getChildAccountsTotalDailyLandingPageSales();
        this.landingNum = response.stats.total_amount;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.landingPagesLoading = false;
      }
    },
    async fetchAutomationConversionsCount() {
      this.automationConversionsLoading = true;

      try {
        const response =
          await getChildAccountsDailyAutomationConversionsTotalSum();
        this.automationConversionsNum = response?.total_conversion_count;
        this.automationConversionsLoading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.automationConversionsLoading = false;
      }
    },
  },
};
</script>
<style scoped>
.kpi-wrapper {
  margin: 2rem;
  display: flex;
  flex-direction: column;
  border: 1px solid #e1e2e8;
  border-radius: 8px;
  background-color: #fff;
  padding: 24px;
  gap: 16px;
  height: 100%;
  span {
    font-weight: 500;
    font-size: 16px;
  }
}
.kpi-container {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  height: 100%;
  .kpi-card {
    display: flex;
    max-width: 100%;
    flex-direction: column;
    border: 1px solid var(--xpl-color-stroke-lm);
    height: 100%;
    padding: 0.8rem 1rem;
    justify-content: center;
    align-items: flex-start;
    border-radius: 8px;
    .kpi-name {
      font-size: 14px;
    }
    .kpi-stat {
      font-weight: 600;
      font-size: 25px;
    }
    .kpi-name-wrapper {
      display: flex;
      align-items: center;
      gap: 2px;
      justify-content: space-between;
      width: 100%;
      .expand-arrow {
        transition: transform 0.3s ease;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        &.expanded {
          transform: rotate(90deg);
        }
      }
    }
    &:hover {
      border: 1px solid #6923f4;
    }
  }
  .active {
    border: 1px solid #6923f4;
  }
  .expanded-container {
    grid-column: 1 / -1;
    border-radius: 8px;
    margin-top: 16px;
    display: none;
    &.show {
      display: block;
    }
  }
}
::v-deep .xpl-data-card dt {
  font-weight: 500;
}
.wrapper-name {
  display: flex;
  align-items: center;
  gap: 6px;
  xpl-icon {
    cursor: pointer;
  }
}
xpl-icon {
  cursor: pointer;
}
</style>
