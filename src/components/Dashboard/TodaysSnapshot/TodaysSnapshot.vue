<template>
  <div class="kpi-wrapper">
    <div class="wrapper-name">
      <span>Today's Snapshot</span>
      <div>
        <xpl-tooltip
          text="Account activity for current calendar day"
          position="bottom-middle"
          hide-arrow="false"
        >
          <xpl-icon icon="circle-info" :size="16"></xpl-icon>
        </xpl-tooltip>
      </div>
    </div>
    <div class="kpi-container">
      <div class="kpi-card" v-for="kpi in visibleSnapshotKPIs" :key="kpi.id">
        <div class="kpi-name-wrapper">
          <span class="kpi-name">{{ kpi.name }}</span>
          <xpl-tooltip
            :text="kpi.tooltip"
            position="top-middle"
            hide-arrow="false"
          >
            <xpl-icon icon="circle-info" :size="16" />
          </xpl-tooltip>
        </div>
        <span class="kpi-stat">{{ getStatValue(kpi.id) }}</span>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      snapshotKPIs: [
        {
          id: 'active-automations',
          name: 'Active Automations',
          shown: true,
          tooltip:
            'The number of automated campaigns that are currently running.',
        },
        {
          id: 'contacts-created',
          name: 'Contacts Created',
          shown: true,
          tooltip: 'The number of new people added to your contact list today.',
        },
        {
          id: 'automated-conversion',
          name: 'Automation Conversions',
          shown: true,
          tooltip:
            'The number of people who completed an automation goal today.',
        },
        {
          id: 'landing-page-total',
          name: 'Landing Pages Sales Total',
          shown: this.$store.getters.currentUserActiveVendor === 'marianatek',
          tooltip:
            'The total amount of revenue made from your landing pages today.',
        },
        {
          id: 'emails-sent',
          name: 'Automated Emails Sent',
          shown: true,
          tooltip:
            'The total number of emails automatically sent to your contacts from your active campaigns today.',
        },
        {
          id: 'sms-sent',
          name: 'Automated SMS Sent',
          shown: true,
          tooltip:
            'The number of text messages automatically sent from your active campaigns today.',
        },
      ],
      automatedConversion: 0,
      activeCampaigns: 0,
      autoSentEmails: 0,
      autoSentSms: 0,
      dailyRevenue: 0,
      contactsNum: 0,
    };
  },
  computed: {
    visibleSnapshotKPIs() {
      return this.snapshotKPIs.filter((kpi) => kpi?.shown);
    },
  },
  created() {
    this.getAutomationConversion();
    this.getActiveCampaignsNumber();
    this.getAutoSentItemsTodayNumber();
    this.getDailyRevenueNum();
    this.getTodayCreatedContacts();
  },
  methods: {
    getAutomationConversion() {
      api
        .getAutomationConversionNum()
        .then((response) => {
          this.automatedConversion = response.daily_goal_total;
        })
        .catch((error) => {
          console.error('Error fetching automation conversion:', error);
        });
    },
    getActiveCampaignsNumber() {
      api
        .getActiveCampaignsNum()
        .then((response) => {
          this.activeCampaigns = response.active_campaigns_count;
        })
        .catch((error) => {
          console.error('Error fetching active campaigns:', error);
        });
    },
    getAutoSentItemsTodayNumber() {
      api
        .getAutoSentItemsTodayNum()
        .then((response) => {
          this.autoSentEmails = response.emails;
          this.autoSentSms = response.sms;
        })
        .catch((error) => {
          console.error('Error fetching auto sent items:', error);
        });
    },
    getDailyRevenueNum() {
      api
        .getDailyRevenue()
        .then((response) => {
          this.dailyRevenue = response.stats.total_amount;
        })
        .catch((error) => {
          console.error('Error fetching daily revenue:', error);
        });
    },
    getTodayCreatedContacts() {
      api
        .getNumOfTodayCreatedContacts()
        .then((response) => {
          this.contactsNum = response.count;
        })
        .catch((error) => {
          console.error('Error fetching today created contacts:', error);
        });
    },
    getStatValue(id) {
      switch (id) {
        case 'automated-conversion':
          return this.automatedConversion;
        case 'active-automations':
          return this.activeCampaigns;
        case 'landing-page-total':
          return this.dailyRevenue > 0
            ? this.$filters.prettyCurrency(this.dailyRevenue)
            : '-';
        case 'emails-sent':
          return this.autoSentEmails;
        case 'sms-sent':
          return this.autoSentSms;
        case 'contacts-created':
          return this.contactsNum;
        default:
          return '-';
      }
    },
  },
};
</script>
<style scoped>
.kpi-wrapper {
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
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  height: 100%;
  .kpi-card {
    display: flex;
    max-width: 100%;
    flex-direction: column;
    border: 1px solid var(--xpl-color-stroke-lm);
    height: 100%;
    padding: 0.5rem 1rem;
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
