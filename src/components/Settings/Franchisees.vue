<template>
  <div>
    <div class="header">
      <h2>Child Account Management</h2>
      <ApolloPopover position="bottom-middle" display="arrow">
        <template #trigger>
          <span>
            <ApolloButton variant="secondary" size="sm" :loading="loading">
              Options <ApolloIcon icon="chevron-down" />
            </ApolloButton>
          </span>
        </template>
        <div class="bb-button-dropdown-content">
          <ApolloDropdownOption :onClick="() => handleCommand('addFranchise')">
            Add New Child Account
          </ApolloDropdownOption>
          <ApolloDropdownOption
            :onClick="() => handleCommand('applyBranding')"
            v-if="$store.getters.isStaff"
          >
            Sync Branding Settings
          </ApolloDropdownOption>
          <ApolloDropdownOption
            :onClick="() => handleCommand('enableTurfedContact')"
            v-if="!is_timeline_turfed && timelineTurfingEnabled"
          >
            Enable Timeline Turfing
          </ApolloDropdownOption>
          <ApolloDropdownOption
            :onClick="() => handleCommand('disableTurfedContact')"
            v-if="is_timeline_turfed && timelineTurfingEnabled"
          >
            Disable Timeline Turfing
          </ApolloDropdownOption>
        </div>
      </ApolloPopover>

      <NewFranchisee
        v-if="franchisee_modal"
        :franchise="$store.getters.contextAccount"
      />
    </div>
    <div
      class="bb-row top-banner"
      v-if="
        $store.getters.contextAccount.active_vendors.indexOf('marianatek') >
          -1 &&
        [1288, 2740, 2956].indexOf(Number($store.getters.contextAccount?.id)) >
          -1
      "
    >
      <div class="bb-col" style="width: 100%">
        <BbCard
          v-if="!turfLoading"
          :class="['bb-card', is_timeline_turfed ? '' : 'inactive']"
        >
          <div class="display-small">NEW - Turfed Contact Timelines</div>

          <div class="inner">
            <span v-if="is_timeline_turfed"
              >Timelines Displaying Events for Connected Locations Only</span
            >
            <span v-if="!is_timeline_turfed"
              >Timelines Displaying Events for All Locations</span
            >
          </div>
        </BbCard>
      </div>
    </div>
    <BbCard class="bb-card" v-for="fr in franchisees" :key="fr.id">
      <div class="bb-row">
        <div class="bb-col" style="width: 50%">
          <div class="display-small">{{ fr.name }}</div>
          <div style="margin-top: 1rem" class="display-caption subdued">
            Details
          </div>

          <div v-if="fr.site_id" class="display-caption">
            MINDBODY Site ID: {{ fr.site_id }}

            <div>
              <div v-if="fr.confirmed">
                <xpl-badge
                  variant="success"
                  dot="true"
                  data-test-id="badge-active-sync"
                >
                  Active Sync</xpl-badge
                >
              </div>
              <div v-if="!fr.confirmed">
                <xpl-badge
                  variant="error"
                  dot="true"
                  data-test-id="badge-not-synced"
                  >Not Synced</xpl-badge
                >
              </div>
            </div>
          </div>

          <div class="display-caption">
            <span v-if="fr.sms">
              <xpl-badge
                variant="success"
                dot="true"
                data-test-id="badge-sms-enabled"
              >
                SMS Enabled</xpl-badge
              >
            </span>
            <span v-if="!fr.sms">
              <xpl-badge
                variant="error"
                dot="true"
                data-test-id="badge-sms-not-enabled"
                >SMS Not Enabled</xpl-badge
              >
            </span>
          </div>
        </div>

        <div style="width: 50%" class="text-right bb-col">
          <ApolloPopover position="bottom-middle" display="arrow">
            <template #trigger>
              <span>
                <ApolloButton
                  variant="secondary"
                  size="sm"
                  :loading="
                    switchLoadingAccountId === fr.id ||
                    corpPaidLoadingAccountId === fr.id ||
                    fr.loading
                  "
                >
                  Options <ApolloIcon icon="chevron-down" />
                </ApolloButton>
              </span>
            </template>
            <div class="bb-button-dropdown-content">
              <ApolloDropdownOption
                :onClick="() => handleChildAccountCommand('goToAccount', fr)"
                >Go to Account</ApolloDropdownOption
              >
              <ApolloDropdownOption
                :onClick="() => handleChildAccountCommand('applyHqFooter', fr)"
                v-if="$store.getters.isStaff"
                >Apply Footer From HQ</ApolloDropdownOption
              >
              <ApolloDropdownOption
                :onClick="
                  () => handleChildAccountCommand('setCorporatePaid', fr)
                "
                v-if="$store.getters.isStaff"
                >Set as Corporate Paid</ApolloDropdownOption
              >
            </div>
          </ApolloPopover>
        </div>
      </div>
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import NewFranchisee from './NewFranchisee.vue';
import { buildAccountSwitchTarget } from '@/utils/accountSwitchNavigation';

export default {
  components: {
    NewFranchisee,
  },
  data() {
    return {
      turfLoading: true,
      franchisee_modal: false,
      corpPaidLoadingAccountId: null,
      switchLoadingAccountId: null,
      applyFooterLoading: false,
      franchisees: [],
      is_timeline_turfed: null,
      loading: false,
    };
  },
  mounted() {
    EventBus.$on('new_franchisee.close', () => {
      this.franchisee_modal = false;
    });
  },
  created() {
    this.fetchFranchisees();
    this.fetchIsTimelineTurfed();
  },
  beforeUnmount() {
    EventBus.$off('new_franchisee.close');
  },
  computed: {
    timelineTurfingEnabled() {
      const contextAccount = this.$store.getters.contextAccount;
      return (
        contextAccount.active_vendors.indexOf('marianatek') > -1 &&
        [1288, 2740, 2956].indexOf(Number(contextAccount?.id)) > -1
      );
    },
  },
  methods: {
    async handleCommand(command) {
      if (command === 'addFranchise') {
        this.addNewFranchisee();
      }
      if (command === 'applyBranding') {
        this.applyBranding();
      }
      if (command === 'enableTurfedContact') {
        await this.updateTurfedTimeline(true);
      }
      if (command === 'disableTurfedContact') {
        await this.updateTurfedTimeline(false);
      }
    },

    handleChildAccountCommand(command, childAccount) {
      if (command === 'goToAccount') {
        this.switchAccount(childAccount.id);
      }
      if (command === 'setCorporatePaid') {
        this.setCorpPaid(childAccount.id);
      }
      if (command === 'applyHqFooter') {
        this.applyFooter(childAccount);
      }
    },

    async updateTurfedTimeline(updatedTurfedValue) {
      const payload = {
        is_timeline_turfed: updatedTurfedValue,
      };
      try {
        const response = await api.updatetIsTimelineTurfed(payload);
        this.is_timeline_turfed = response.is_timeline_turfed;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchIsTimelineTurfed() {
      try {
        const response = await api.getIsTimelineTurfed();
        this.is_timeline_turfed = response.is_timeline_turfed;
        this.turfLoading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    applyFooter(franchise) {
      const { id } = franchise;
      const payload = {
        account_id: id,
      };

      this.$confirm(
        'Are you sure you want to do this? It will override the footer in this account.'
      ).then(() => {
        this.franchisees = this.franchisees.map((f) =>
          f.id === id ? { ...f, loading: true } : f
        );
        api
          .applyFranchiseFooter(payload)
          .then((response) => {
            this.franchisees = this.franchisees.map((f) =>
              f.id === id ? { ...f, loading: false } : f
            );
            this.$message({ type: 'success', message: response });
          })
          .catch((err) => {
            this.franchisees = this.franchisees.map((f) =>
              f.id === id ? { ...f, loading: false } : f
            );
            this.$message({ type: 'error', message: err });
          });
      });
    },
    applyBranding() {
      this.$confirm(
        'Are you sure you want to do this? This is irreversible and will override branding in the Franchisees'
      ).then(() => {
        this.loading = true;
        api
          .syncBranding()
          .then((response) => {
            this.loading = false;
            this.$message({ type: 'success', message: response });
          })
          .catch((err) => {
            this.loading = false;
            this.$message({ type: 'error', message: err });
          });
      });
    },
    addNewFranchisee() {
      this.franchisee_modal = true;
    },
    setCorpPaid(accountId) {
      this.corpPaidLoadingAccountId = accountId;
      const payload = {
        account_id: accountId,
      };

      api
        .setAsCorpPaid(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.corpPaidLoadingAccountId = null;
        })
        .catch((err) => {
          this.corpPaidLoadingAccountId = null;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchFranchisees() {
      api
        .getChildrenAccounts()
        .then((response) => {
          this.franchisees = response.children;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    switchAccount(accountId) {
      const payload = {
        account_id: accountId,
      };
      const multiAccountEnabledBefore = Boolean(
        this.$store.getters.featureFlags?.multiAccountEnabled
      );

      this.switchLoadingAccountId = accountId;

      api
        .switchMembership(payload)
        .then(async (response) => {
          await this.$store.dispatch('refreshUser');
          let flagsReadyForTarget = !multiAccountEnabledBefore;
          if (multiAccountEnabledBefore) {
            try {
              await this.$store.dispatch('getConfigCat', { accountId });
              flagsReadyForTarget = true;
            } catch {
              // hard reload
            }
          }
          this.$message({ type: 'success', message: response });
          if (
            flagsReadyForTarget &&
            this.$store.getters.featureFlags?.multiAccountEnabled
          ) {
            await this.$store.dispatch('clearAccountScopedCaches');
            this.$router.push(buildAccountSwitchTarget(accountId, ''));
          } else {
            window.location.href = '/dashboard';
          }
          this.switchLoadingAccountId = null;
        })
        .catch((err) => {
          this.switchLoadingAccountId = null;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
h2 {
  margin-bottom: 2rem;
}

.display-caption {
  margin-top: 0.2rem;
}

.bb-card + .bb-card {
  margin-top: 1rem;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.top-banner {
  margin-top: 2rem;
  margin-bottom: 0.625rem;
}

.top-banner .inactive {
  background-color: #f2bebe;
}

.top-banner .inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 1rem;
  color: #00152a;
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
  z-index: 2;
}

::v-deep .xpl-popover__arrow {
  z-index: 3;
}
</style>
