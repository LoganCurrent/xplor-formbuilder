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
      <div
        class="settings-sidebar"
        :class="[
          'settings-sidebar',
          isFranchiseMappingTab
            ? 'settings-sidebar settings-sidebar-mapping-padding'
            : 'settings-sidebar',
        ]"
      >
        <div class="title">Company Settings</div>
        <div class="tabs">
          <div
            :class="['tab', tabs.profile ? 'selected' : '']"
            @click="toggleTab('profile')"
          >
            Company Profile
          </div>
          <div
            :class="['tab', tabs.merge_tags ? 'selected' : '']"
            @click="toggleTab('merge_tags')"
          >
            Merge Tags
          </div>
          <div
            :class="['tab', tabs.franchisees ? 'selected' : '']"
            @click="toggleTab('franchisees')"
            v-if="$store.getters.contextAccount?.franchise"
          >
            Child Accounts
          </div>
          <div
            :class="['tab', tabs.franchise_mapping ? 'selected' : '']"
            @click="toggleTab('franchise_mapping')"
            data-test-mapped-values
            v-if="shouldShowElement"
          >
            Mapped Values
          </div>

          <div
            :class="['tab', tabs.team ? 'selected' : '']"
            @click="toggleTab('team')"
          >
            Team
          </div>
          <div
            :class="['tab', tabs.groups ? 'selected' : '']"
            @click="toggleTab('groups')"
          >
            User Groups
          </div>
          <div
            :class="['tab', tabs.billing ? 'selected' : '']"
            @click="toggleTab('billing')"
            v-if="$store.getters.showBilling"
          >
            Billing
          </div>
          <div
            :class="['tab', tabs.integrations ? 'selected' : '']"
            @click="toggleTab('integrations')"
          >
            Integrations
          </div>
          <div class="tab" @click="openQuickBrand()">Company Brand</div>
          <div
            :class="['tab', tabs.emails ? 'selected' : '']"
            @click="toggleTab('emails')"
          >
            Emails
          </div>
          <div
            v-if="
              !$store.getters.featureFlags.moveLandingPageSettings &&
              !$store.getters.isUIAVendor
            "
            :class="['tab', tabs.landing_pages ? 'selected' : '']"
            @click="toggleTab('landing_pages')"
          >
            Landing Pages
          </div>

          <div
            v-if="
              $store.getters.isBrandBotAdmin ||
              $store.getters.contextAccount?.pivot?.permission === 'admin'
            "
            :class="['tab', tabs.admin_twilio_compliance ? 'selected' : '']"
            @click="toggleTab('admin_twilio_compliance')"
          >
            Twilio Compliance
          </div>

          <div
            v-else
            :class="['tab', tabs.admin_twilio_compliance ? 'selected' : '']"
            @click="twilio_dialog_visible = true"
          >
            Twilio Compliance
          </div>
        </div>

        <div class="title">User Settings</div>

        <div class="tabs">
          <div
            :class="['tab', tabs.user_profile ? 'selected' : '']"
            @click="toggleTab('user_profile')"
          >
            User Profile
          </div>
          <div
            :class="['tab', tabs.notifications ? 'selected' : '']"
            @click="toggleTab('notifications')"
          >
            Notifications
          </div>
        </div>

        <div v-if="$store.getters.isStaff">
          <div class="title">Admin</div>
          <div class="tabs">
            <div
              :class="['tab', tabs.admin_onboarding ? 'selected' : '']"
              @click="toggleTab('admin_onboarding')"
            >
              Onboarding
            </div>
            <div
              :class="['tab', tabs.admin_subscription ? 'selected' : '']"
              @click="toggleTab('admin_subscription')"
            >
              Subscription
            </div>
            <div
              :class="['tab', tabs.admin_templates ? 'selected' : '']"
              @click="toggleTab('admin_templates')"
            >
              Templates
            </div>
            <div
              :class="['tab', tabs.admin_mindbody ? 'selected' : '']"
              @click="toggleTab('admin_mindbody')"
            >
              MINDBODY
            </div>
            <div
              :class="['tab', tabs.admin_twilio ? 'selected' : '']"
              @click="toggleTab('admin_twilio')"
            >
              Twilio
            </div>
            <div
              :class="['tab', tabs.admin_checkoutflows ? 'selected' : '']"
              @click="toggleTab('admin_checkoutflows')"
            >
              Checkout Flows
            </div>
            <div
              :class="['tab', tabs.debug ? 'selected' : '']"
              @click="toggleTab('debug')"
            >
              Debug
            </div>

            <div
              :class="['tab', tabs.horizontal_builder ? 'selected' : '']"
              @click="toggleTab('horizontal_builder')"
              v-if="$store.getters.featureFlags.conditionBuilderDemoEnabled"
            >
              Horizontal Builder
            </div>

            <div
              :class="['tab', tabs.feature_flag ? 'selected' : '']"
              @click="toggleTab('feature_flag')"
            >
              Add On Configuration
            </div>
            <div
              :class="['tab', tabs.admin_bulk_merge_tags ? 'selected' : '']"
              @click="toggleTab('admin_bulk_merge_tags')"
            >
              Bulk Update Merge Tags
            </div>
          </div>
        </div>
      </div>
      <div
        class="settings-inner"
        :class="[
          'settings-inner',
          isFranchiseMappingTab
            ? 'settings-inner mapping-padding-settings-inner'
            : 'settings-inner',
        ]"
      >
        <CompanyProfileSettings
          v-if="tabs.profile"
          :currentAccount="$store.getters.contextAccount"
        />
        <MergeTags
          v-if="tabs.merge_tags"
          :currentAccount="$store.getters.contextAccount"
        />
        <Franchisees v-if="tabs.franchisees" />
        <FranchiseData
          v-if="
            tabs.franchise_mapping &&
            $store.getters.currentUserActiveVendor !== 'marianatek'
          "
        />
        <TeamSettings v-if="tabs.team" />
        <UserGroups v-if="tabs.groups" />
        <Billing v-if="tabs.billing" />
        <Integrations v-if="tabs.integrations" />
        <EmailSettings v-if="tabs.emails" />
        <CheckoutFlowSettings
          v-if="
            tabs.landing_pages &&
            !$store.getters.isUIAVendor &&
            !$store.getters.featureFlags.moveLandingPageSettings
          "
        />
        <UserProfile v-if="tabs.user_profile" />
        <Notifications v-if="tabs.notifications" />

        <div v-if="$store.getters.isBrandBotAdmin">
          <AdminOnboarding v-if="tabs.admin_onboarding" />
          <AdminSubscription v-if="tabs.admin_subscription" />
          <AdminTemplates v-if="tabs.admin_templates" />
          <AdminMindbody v-if="tabs.admin_mindbody" />
          <AdminTwilio v-if="tabs.admin_twilio" />
          <AdminCheckoutFlows v-if="tabs.admin_checkoutflows" />
          <AdminDebug v-if="tabs.debug" />
          <AdminFeatureFlag v-if="tabs.feature_flag" />
          <AdminBulkMergeTags v-if="tabs.admin_bulk_merge_tags" />
          <XcsHorizontalBuilderDemo
            v-if="
              tabs.horizontal_builder &&
              $store.getters.featureFlags.conditionBuilderDemoEnabled
            "
          />
        </div>

        <TwilioCompliance v-if="tabs.admin_twilio_compliance" />
        <FranchiseHQData
          v-if="
            tabs.franchise_mapping &&
            $store.getters.currentUserActiveVendor === 'marianatek'
          "
          :associationSelectedId="id"
          :type="type"
          ref="franchiseHQData"
        />
      </div>
    </div>
    <ApolloModal
      :is-open="twilio_dialog_visible"
      @modalClosed="twilio_dialog_visible = false"
      size="small"
    >
      <template #title>Twilio Compliance</template>
      <template #body>
        Only account Admin's have permission to configure these settings. Please
        contact an account admin to continue.
      </template>
      <template #primary>
        <ApolloButton variant="primary" @click="twilio_dialog_visible = false">
          Ok
        </ApolloButton>
      </template>
    </ApolloModal>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import AdminBulkMergeTags from './AdminBulkMergeTags.vue';
import AdminCheckoutFlows from './AdminCheckoutFlows.vue';
import AdminDebug from './AdminDebug.vue';
import AdminFeatureFlag from './AdminFeatureFlag.vue';
import AdminMindbody from './AdminMindbody.vue';
import AdminOnboarding from './AdminOnboarding.vue';
import AdminSubscription from './AdminSubscription.vue';
import AdminTemplates from './AdminTemplates.vue';
import AdminTwilio from './AdminTwilio.vue';
import Billing from './Billing.vue';
import CompanyProfileSettings from './CompanyProfileSettings.vue';
import EmailSettings from './EmailSettings.vue';
import FranchiseData from './FranchiseData.vue';
import Franchisees from './Franchisees.vue';
import FranchiseHQData from './FranchiseHQData.vue';
import Integrations from './Integrations.vue';
import MergeTags from './MergeTags.vue';
import Notifications from './Notifications.vue';
import TeamSettings from './TeamSettings.vue';
import TwilioCompliance from './TwilioCompliance.vue';
import UserGroups from './UserGroups.vue';
import UserProfile from './UserProfile.vue';

import { getVendorDataTypes } from '@/api';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import { settingsPath, slugToTab, tabToSlug } from '@/utils/settingsTabSlugs';
import XcsHorizontalBuilderDemo from '../XcsHorizontalBuilderDemo.vue';
import CheckoutFlowSettings from './CheckoutFlowSettings.vue';

export default {
  props: ['tab', 'type', 'id'],
  components: {
    CompanyProfileSettings,
    Franchisees,
    FranchiseData,
    TeamSettings,
    UserGroups,
    Billing,
    Integrations,
    EmailSettings,
    UserProfile,
    Notifications,
    AdminOnboarding,
    AdminSubscription,
    AdminTemplates,
    AdminMindbody,
    AdminTwilio,
    AdminCheckoutFlows,
    AdminDebug,
    AdminFeatureFlag,
    AdminBulkMergeTags,
    FranchiseHQData,
    TwilioCompliance,
    CheckoutFlowSettings,
    MergeTags,
    ApolloModal,
    ApolloButton,
    XcsHorizontalBuilderDemo,
  },
  data() {
    return {
      switch_account: false,
      tabs: {
        profile: false,
        franchisees: false,
        franchise_mapping: false,
        team: false,
        groups: false,
        billing: false,
        integrations: false,
        emails: false,
        checkoutflow: false,
        reporting: false,
        user_profile: false,
        notifications: false,
        admin_onboarding: false,
        admin_subscription: false,
        admin_templates: false,
        admin_mindbody: false,
        admin_twilio: false,
        admin_checkoutflows: false,
        debug: false,
        admin_bulk_merge_tags: false,
        selected_mapping_association: null,
        admin_twilio_compliance: false,
        merge_tags: false,
        horizontal_builder: false,
      },
      twilio_dialog_visible: null,
    };
  },
  beforeRouteLeave(to, from) {
    return this.showPromptOnRouteChange(from);
  },
  mounted() {
    EventBus.$on('account_switch.close', () => {
      this.account_switch = false;
    });
    // EventBus.$on('select_mapping_association', (payload) => {
    //   this.selected_mapping_association = payload;
    //   this.tabs.franchise_mapping = true;
    // });
  },
  created() {
    this.tabs[slugToTab(this.tab)] = true;
  },
  beforeUnmount() {
    EventBus.$off('account_switch.close');
    EventBus.$off('select_mapping_association');
  },

  watch: {
    $route: 'activateTab',
  },
  computed: {
    activeTabKey() {
      return slugToTab(this.tab);
    },
    isFranchiseMappingTab() {
      return this.activeTabKey === 'franchise_mapping';
    },
    shouldShowElement() {
      const isHQ = this.$store.getters.isHQ;
      const activeVendor = this.$store.getters.currentUserActiveVendor;
      const isChildAccount =
        this.$store.getters.contextAccount?.is_child ?? false;

      const conditionMarianatek =
        isHQ && activeVendor === 'marianatek' && !isChildAccount;
      const conditionMboPike =
        !isHQ &&
        (activeVendor === 'mindbody' || activeVendor === 'pike13') &&
        isChildAccount;

      return conditionMarianatek || conditionMboPike;
    },
  },
  methods: {
    activateTab() {
      // eslint-disable-next-line
      for (const tab in this.tabs) {
        this.tabs[tab] = false;
      }
      this.tabs[slugToTab(this.tab)] = true;
    },
    async toggleTab(tab) {
      if (
        tab === 'franchise_mapping' &&
        this.$store.state.featureFlagSettings.hqDataMapping
      ) {
        try {
          const response = await getVendorDataTypes();
          this.$router.push({
            name: 'franchise mapping type',
            params: {
              tab: tabToSlug('franchise_mapping'),
              type: response.types[0],
            },
          });
        } catch (error) {
          this.$message({ type: 'error', message: error });
        }
      } else {
        this.$router.push(settingsPath(tab));
      }
    },
    openQuickBrand() {
      this.$router.push('/settings/company_brand');
    },
    showPromptOnRouteChange(from) {
      const isMappedValue = slugToTab(from.params.tab) === 'franchise_mapping';
      if (!isMappedValue) return;

      const child = this.$refs.franchiseHQData;
      if (child && typeof child.confirmLeave === 'function') {
        return new Promise((resolve) => {
          child.confirmLeave(resolve);
        });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.setting-container {
  &.growth-hub-active {
    margin-top: 112px;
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
.settings-sidebar-mapping-padding {
  padding-right: 0;
}
.settings-sidebar-mapping-padding::-webkit-scrollbar {
  display: none;
}
.mapping-padding-settings-inner {
  padding-top: 0;
  padding-left: 16rem;
  padding-right: 0;
}
</style>
