<template>
  <div>
    <div class="card">
      <div class="card-body">
        <div class="title">
          <div>
            <span
              :class="['step-number', enrollmentRuleExists ? 'complete' : '']"
            >
              <span v-if="enrollmentRuleEmpty">1</span>
              <ApolloIcon
                icon="check-2"
                v-if="enrollmentRuleExists"
                :size="16"
              />
            </span>
            {{ title }}
          </div>
          <div>
            <ApolloTooltip
              position="bottom-middle"
              text="This feature is disabled for archived automations"
              v-if="
                campaignIsArchived &&
                enrollmentRuleExists &&
                !selectedOption &&
                !hideButtons
              "
            >
              <ApolloButton variant="secondary" :disabled="true">
                Edit
              </ApolloButton>
            </ApolloTooltip>
            <ApolloButton
              v-if="
                !campaignIsArchived &&
                enrollmentRuleExists &&
                !selectedOption &&
                !hideButtons
              "
              data-testid="edit-enrollment-rule-button"
              variant="secondary"
              @click.stop="editEnrollmentRule"
            >
              Edit
            </ApolloButton>
          </div>
        </div>

        <div
          class="options-container"
          v-if="selectedOption === null && enrollmentRuleEmpty"
        >
          <div class="quick-options">
            <div class="title" v-if="$store.getters.isPike13">
              Quick Options
            </div>
            <div class="options" v-if="$store.getters.isPike13">
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('ff56be42-b88b-4abe-82b3-c47e5d485660')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/5c48a13c-ac7f-4873-9d23-cba7b05f206e.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Purchase</div>
                  <span
                    >Any contact who purchases a specific product for the first
                    time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('36fd8c92-65ea-4395-8429-c443afad1eae')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/033c6574-fc3d-4ee8-9970-889790c432d6.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Starts a Plan</div>
                  <span
                    >Any contact who starts a specific plan for the first
                    time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('919d821d-4f0c-4993-b916-f02607fd901f')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/af62480f-6da6-4519-9d24-de4996a30d98.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">First Visit</div>
                  <span
                    >Any contact after their first visit on any or a plan</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('1e6a8fb2-8205-41fa-87a8-a46a0c2327dd')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/8cfb3bd2-1742-4be3-9ff6-51a9a42241d8.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">All Time Visits</div>
                  <span
                    >Any contact if they do not make a purchase or visit your
                    business for a given time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('10f161c2-3998-4922-a720-31bfba7744ff')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/d2b29794-384f-4e75-9ac8-5fe1b4d9c92f.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">No interaction in a while</div>
                  <span
                    >Any contact if they do not make a purchase or visit your
                    business for a given time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('737adbd7-24b9-417f-a079-d245cd96a33c')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/202eac6b-5e86-491a-89f6-b306bd101800.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Created a Profile</div>
                  <span>Any contact after they create a Pike13 profile</span>
                </div>
              </div>
            </div>

            <div
              class="title"
              v-if="
                !(
                  $store.getters.isPike13 ||
                  $store.getters.isMT ||
                  $store.getters.isUIAVendor
                )
              "
            >
              Quick Options
            </div>
            <div
              class="options"
              v-if="
                !(
                  $store.getters.isPike13 ||
                  $store.getters.isMT ||
                  $store.getters.isUIAVendor
                )
              "
            >
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('5c48a13c-ac7f-4873-9d23-cba7b05f206e')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/5c48a13c-ac7f-4873-9d23-cba7b05f206e.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Purchase</div>
                  <span
                    >Any contact who purchases a specific pricing option(s) for
                    the first time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('033c6574-fc3d-4ee8-9970-889790c432d6')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/033c6574-fc3d-4ee8-9970-889790c432d6.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Purchase and Visit</div>
                  <span
                    >Any contact who purchases and visits using a specific
                    pricing option(s) for the first time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('27fb545f-fc3f-4cd0-9b4c-6de1983a3a8b')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/27fb545f-fc3f-4cd0-9b4c-6de1983a3a8b.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Assigned a Membership</div>
                  <span
                    >Any contact who is assigned a membership type for the first
                    time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('af62480f-6da6-4519-9d24-de4996a30d98')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/af62480f-6da6-4519-9d24-de4996a30d98.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">First Visit</div>
                  <span
                    >Any contact after their first visit on any or a specific
                    pricing option</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('d2b29794-384f-4e75-9ac8-5fe1b4d9c92f')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/d2b29794-384f-4e75-9ac8-5fe1b4d9c92f.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">No interaction in a while</div>
                  <span
                    >Any contact if they do not make a purchase or visit your
                    business for a given time</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('8cfb3bd2-1742-4be3-9ff6-51a9a42241d8')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/8cfb3bd2-1742-4be3-9ff6-51a9a42241d8.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">All Time Visits</div>
                  <span
                    >Any contact after they visit a certain amount of times
                    ever</span
                  >
                </div>
              </div>
              <div
                class="option"
                :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
                @click.stop="
                  selectQuickOption('202eac6b-5e86-491a-89f6-b306bd101800')
                "
              >
                <div class="icon">
                  <img
                    src="https://assets.brandbot.com/public/icons/conditions/202eac6b-5e86-491a-89f6-b306bd101800.svg"
                  />
                </div>
                <div class="name">
                  <div class="header">Created a Profile</div>
                  <span>Any contact after they create a MINDBODY profile</span>
                </div>
              </div>
            </div>
          </div>

          <CreateAutomationSegment
            :disabled="campaignIsArchived"
            disabledReason="This feature is disabled for archived automations"
            :contact_list="campaign.enrollment_rule"
            :openSidebar="openSidebar"
            v-if="$store.getters.featureFlags.newCustomAutomationSegment"
          />
          <div class="quick-options" v-else>
            <div class="title" data-testid="quick-options-title">
              Advanced Options
            </div>
            <div>
              <ApolloTooltip
                v-if="campaignIsArchived"
                text="This feature is disabled for archived automations"
                position="bottom-middle"
              >
                <div class="options" style="cursor: not-allowed !important">
                  <div class="option archived-campaign-disable">
                    <div class="icon">
                      <img
                        src="https://assets.brandbot.com/public/icons/conditions/advanced.svg"
                      />
                    </div>
                    <div class="name">
                      <div class="header">Custom Rule</div>
                      <span
                        >Use our advanced rule builder to combine any of our 20+
                        conditions</span
                      >
                    </div>
                  </div>
                </div>
              </ApolloTooltip>
              <div class="options" v-else>
                <div class="option" @click.prevent="conditions_sidebar = true">
                  <div class="icon">
                    <img
                      src="https://assets.brandbot.com/public/icons/conditions/advanced.svg"
                    />
                  </div>
                  <div class="name">
                    <div class="header">Custom Rule</div>
                    <span
                      >Use our advanced rule builder to combine any of our 20+
                      conditions</span
                    >
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="selected-options" v-if="selectedOption">
          <div class="btn-back" @click.prevent="clearSetup">
            Select a different option
          </div>
          <div v-if="!advanced_rule">
            <Purchase
              v-if="selectedOption === '5c48a13c-ac7f-4873-9d23-cba7b05f206e'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PurchaseAndVisit
              v-if="selectedOption === '033c6574-fc3d-4ee8-9970-889790c432d6'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <Membership
              v-if="selectedOption === '27fb545f-fc3f-4cd0-9b4c-6de1983a3a8b'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <FirstVisit
              v-if="selectedOption === 'af62480f-6da6-4519-9d24-de4996a30d98'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <LastVisit
              v-if="selectedOption === 'd2b29794-384f-4e75-9ac8-5fe1b4d9c92f'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <MilestoneVisits
              v-if="selectedOption === '8cfb3bd2-1742-4be3-9ff6-51a9a42241d8'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <CreatedMindbodyProfile
              v-if="selectedOption === '202eac6b-5e86-491a-89f6-b306bd101800'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />

            <PikeFirstVisit
              v-if="selectedOption === '919d821d-4f0c-4993-b916-f02607fd901f'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikeLastVisit
              v-if="selectedOption === '10f161c2-3998-4922-a720-31bfba7744ff'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikeProfile
              v-if="selectedOption === '737adbd7-24b9-417f-a079-d245cd96a33c'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikePurchase
              v-if="selectedOption === 'ff56be42-b88b-4abe-82b3-c47e5d485660'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikeHasAPlan
              v-if="selectedOption === '2d5f2b5c-1620-451a-96fb-0f96bab671e0'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikeStartsAPlan
              v-if="selectedOption === '36fd8c92-65ea-4395-8429-c443afad1eae'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
            <PikeAllTimeVisits
              v-if="selectedOption === '1e6a8fb2-8205-41fa-87a8-a46a0c2327dd'"
              :uuid="selectedOption"
              :rule="campaign.enrollment_rule.rule"
            />
          </div>
          <div
            v-if="
              advanced_rule &&
              !$store.getters.featureFlags.newCustomAutomationSegment
            "
          >
            <p style="display: flex; justify-content: space-between">
              The contact meets the following rule
              <button
                class="xpl-button xpl-button--secondary"
                type="button"
                data-testid="advanced-rule-additional-edit-button"
                @click="conditions_sidebar = true"
              >
                Edit
              </button>
            </p>
            <RuleEnglishHybrid
              :rule="campaign.enrollment_rule.rule"
              :enrollment="true"
            />
            <div style="margin-top: 1rem">
              <button
                type="button"
                class="xpl-button xpl-button--primary"
                @click="
                  advanced_rule = false;
                  selectedOption = null;
                "
              >
                Save
              </button>
            </div>
          </div>
        </div>

        <div class="english" v-if="enrollmentRuleExists && !selectedOption">
          <EnrollmentEnglish
            :rule="currentEnrollmentRule"
            v-if="currentEnrollmentRule.condition.quick"
          />
          <div v-else>
            <div style="margin-bottom: 1rem">
              Any contacts when they meet the following rule:
            </div>
            <RuleEnglishHybrid
              :rule="campaign.enrollment_rule.rule"
              :enrollment="true"
            />
          </div>
        </div>
        <div class="options-container">
          <CampaignOverviewButtons
            :uuid="campaign.uuid"
            :campaign_prop="campaign"
            :add_contact_popover_text="getContactSectionPopoverText()"
            :add_segment_popover_text="getContactSectionPopoverText()"
            :disable_add_contact="!campaignIsActive"
            :disable_add_contact_popover="campaignIsActive"
            :disable_add_segment="!campaignIsActive"
            :disable_add_segment_popover="
              !campaignIsArchived && campaignIsActive
            "
          />
        </div>

        <div class="help">
          <a
            href="https://docs.brandbot.com/en/articles/3854879-auto-campaigns-entry-rules"
            target="_blank"
            class="btn btn-bb-learn-more"
          >
            <ApolloIcon icon="circle-info" />
            <span data-testId="enrollment-rule">
              Learn more about automation enrollment rule
            </span>
          </a>
        </div>
      </div>
    </div>
    <ConditionsSidebarHybrid
      v-if="conditions_sidebar"
      :contact_list="campaign.enrollment_rule"
      :enrollment="true"
    />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import EnrollmentEnglish from './EnrollmentEnglish.vue';
import Purchase from './Quick/Purchase.vue';
import PurchaseAndVisit from './Quick/PurchaseAndVisit.vue';
import Membership from './Quick/Membership.vue';
import FirstVisit from './Quick/FirstVisit.vue';
import LastVisit from './Quick/LastVisit.vue';
import MilestoneVisits from './Quick/MilestoneVisits.vue';
import CreatedMindbodyProfile from './Quick/CreatedMindbodyProfile.vue';
import PikeProfile from './Quick/PikeProfile.vue';
import PikePurchase from './Quick/PikePurchase.vue';
import PikeStartsAPlan from './Quick/PikeStartsAPlan.vue';
import PikeHasAPlan from './Quick/PikeHasAPlan.vue';
import PikeLastVisit from './Quick/PikeLastVisit.vue';
import PikeFirstVisit from './Quick/PikeFirstVisit.vue';
import PikeAllTimeVisits from './Quick/PikeAllTimeVisits.vue';
import ConditionsSidebarHybrid from '../../Contacts/ContactLists/Conditions/ConditionsSidebarHybrid.vue';
import RuleEnglishHybrid from '../../Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import CreateAutomationSegment from './CreateAutomationSegment.vue';
import CampaignOverviewButtons from './CampaignOverviewButtons.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';

export default {
  props: ['campaignProp', 'allLiveCheck'],
  components: {
    RuleEnglishHybrid,
    ConditionsSidebarHybrid,
    PikeAllTimeVisits,
    PikeFirstVisit,
    PikeLastVisit,
    PikePurchase,
    PikeStartsAPlan,
    PikeHasAPlan,
    PikeProfile,
    EnrollmentEnglish,
    Purchase,
    PurchaseAndVisit,
    Membership,
    FirstVisit,
    LastVisit,
    MilestoneVisits,
    CreatedMindbodyProfile,
    CreateAutomationSegment,
    CampaignOverviewButtons,
    ApolloButton,
    ApolloTooltip,
  },
  data() {
    return {
      selectedOption: null,
      conditions_sidebar: false,
      advanced_rule: false,
      contacts_warning_show: false,
      title: this.$store.getters.featureFlags.newCustomAutomationSegment
        ? 'Who should enter this Automation?'
        : 'Who should enter this auto-campaign?',
    };
  },
  mounted() {
    EventBus.$on('contact_list.conditions_sidebar.close', () => {
      this.conditions_sidebar = false;
    });

    EventBus.$on('contact_list.refresh', () => {
      this.selectedOption = null;
      EventBus.$emit('campaign.goal.setup');
    });

    EventBus.$on('condition.commit', (payload) => {
      if (payload.type && payload.type === 'goal') {
        return;
      }

      this.campaign.enrollment_rule.rule = [payload];
      this.saveEnrollmentRule();
    });
  },
  beforeUnmount() {
    EventBus.$off('contact_list.conditions_sidebar.close');
    EventBus.$off('condition.commit');
    EventBus.$off('contact_list.refresh');
  },
  computed: {
    campaign() {
      return this.campaignProp;
    },
    hideButtons() {
      if (this.$store.state.user.is_hq_admin || this.$store.getters.isStaff) {
        return false;
      }

      if (this.campaign?.sync_type === 'rules_only') {
        return false;
      }

      if (this.campaign.sync_type && this.campaign.sync_type === 'sync_lock') {
        return true;
      }

      if (
        this.campaign.sync_type &&
        this.campaign.sync_type === 'sync_unlock'
      ) {
        return true;
      }

      return false;
    },
    enrollmentRuleExists() {
      return (
        this.campaign.enrollment_rule.rule &&
        this.campaign.enrollment_rule.rule.length &&
        !this.selectedOption
      );
    },
    enrollmentRuleEmpty() {
      return (
        !this.campaign.enrollment_rule.rule ||
        !this.campaign.enrollment_rule.rule.length ||
        this.selectedOption
      );
    },
    currentEnrollmentRule() {
      if (
        !this.campaign.enrollment_rule.rule ||
        !this.campaign.enrollment_rule.rule.length
      ) {
        return null;
      }

      return this.campaign.enrollment_rule.rule[0];
    },
    campaignIsArchived() {
      if (this.campaign?.is_archived === 1) {
        return true;
      }
      return false;
    },
    campaignIsActive() {
      return Boolean(this.campaign?.turned_on_at);
    },
  },
  methods: {
    clearSetup() {
      this.campaign.enrollment_rule.rule = [];
      this.selectedOption = null;
      this.advanced_rule = false;
    },
    saveEnrollmentRule() {
      const payload = {
        contact_list_id: this.campaign.enrollment_rule.id,
        rule: JSON.stringify(this.campaign.enrollment_rule.rule),
      };

      api
        .saveSmartRule(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.selectedOption = null;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    selectQuickOption(option) {
      this.selectedOption = option;
    },
    editEnrollmentRule() {
      if (this.currentEnrollmentRule.condition.quick) {
        this.selectedOption = this.currentEnrollmentRule.condition.uuid;
      } else {
        if (this.$store.getters.featureFlags.newCustomAutomationSegment) {
          this.conditions_sidebar = true;
        } else {
          this.selectedOption = this.currentEnrollmentRule.condition.uuid;
        }

        this.advanced_rule = true;
      }
    },
    checkCampaignStatus() {
      if (this.campaign.turned_on_at && this.allLiveCheck) {
        this.$router.push('/campaigns/' + this.campaign.uuid + '/enroll');
        this.contacts_warning_show = false;
      }
      this.contacts_warning_show = true;
    },
    openSidebar() {
      this.conditions_sidebar = true;
    },
    getContactSectionPopoverText() {
      if (!this.campaignIsActive) {
        return 'You must start your automation to add contacts or a segment';
      } else if (this.campaignIsArchived) {
        return 'This feature is disabled for archived campaigns';
      }

      return '';
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_variables.scss';
.title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  color: #1d364b;
  line-height: 1.5rem;
  margin-bottom: 0.25rem;
}

.title div {
  display: flex;
  align-items: center;
}

.step-number {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  background-color: var(--xpl-color-secondary-lm);
  margin-right: 1rem;
  color: white;
  font-size: 0.75rem;
}

.step-number.complete {
  background-color: white;
  border: 2px solid var(--xpl-color-secondary-lm);
  color: var(--xpl-color-secondary-lm);
}

.quick-options .title {
  text-transform: uppercase;
  color: #afbcca;
  font-size: 0.625rem;
}

.quick-options :deep(.xpl-tooltip-container) {
  width: 100%;
}

.quick-options .options .option {
  width: 100%;
  display: flex;
  border: 1px solid var(--xpl-color-gray-400);
  border-radius: 6px;
  background-color: #ffffff;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 0.675rem;
  padding-right: 0.675rem;
}

.quick-options .options .option {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  font-size: 0.875rem;
  transition: all 300ms ease-in-out;
  margin-bottom: 0.5rem;
}

.quick-options .options .option:hover {
  cursor: pointer;
  border: 1px solid var(--xpl-color-secondary-lm);
  // box-shadow: 0 2px 4px 0 var(--xpl-color-gray-400);
}

.quick-options .options .option .icon {
  width: 2.25rem;
  height: 2.25rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 0.5rem;
  border-radius: 6px;
  background-color: #eff6fd;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 300ms ease-in-out;
}

.quick-options .options .option:hover .icon {
  background-color: var(--xpl-color-secondary-bg-lm);
}

.quick-options .options .option .icon img {
  width: 1rem;
  max-width: 1rem;
}

.quick-options .options .option .name {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.875rem;
  color: rgba(29, 54, 75, 0.55);
}

.quick-options .options .option .name .header {
  color: rgb(29, 54, 75);
  font-weight: bold;
  margin-right: 1rem;
}

.selected-options {
  margin-left: 2.5rem;
  margin-top: 1.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  border-radius: 6px;
  background-color: rgba(235, 244, 250, 0.51);
  // box-shadow: inset 0 3px 15px 0 rgba(139, 155, 172, 0.13);
}

.selected-options .btn-back {
  text-decoration: underline;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  color: rgb(105, 139, 156);
  font-size: 0.75rem;
  margin-bottom: 1.5rem;
}

a.small.delete {
  margin-left: 0.5rem;
}

.english {
  padding-left: 2.5rem;
}

.options-container {
  margin-left: 2.5rem;
  margin-top: 1.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  border-radius: 6px;
  background-color: rgba(235, 244, 250, 0.51);
  // box-shadow: inset 0 3px 15px 0 rgba(139, 155, 172, 0.13);
}

.card.card-body {
  padding-bottom: 1.5rem;
}

.help {
  margin-top: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.contact-header {
  font-weight: 500;
  color: #000000;
  line-height: 1.5rem;
  font-size: 1rem;
  margin-bottom: 5px;
}
.contact-subdued-text {
  font-size: 0.875rem;

  font-style: normal;
  font-weight: 500;
  line-height: 1.25rem;
  letter-spacing: 0em;
  text-align: left;
  color: #6a6d7d;
  margin: 4px 0 16px 0;
  display: block;
}

.confirm-pop {
  min-width: 5rem;
  background: var(--xpl-color-secondary-lm);
  border: 1px solid var(--xpl-color-secondary-lm);
  border-radius: 5rem;
  cursor: pointer;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.43;
  padding: 6px 1rem;
  outline: none;
  text-align: center;
  text-decoration: none;
  margin-left: 10px;

  &:hover {
    background: linear-gradient(45deg, #3ab8ff 0%, #00cfff 100%);
    background: -webkit-linear-gradient(45deg, #3ab8ff 0%, #00cfff 100%);
    border-color: transparent;
    color: $white-color;
    text-decoration: none;
  }
}

.cancel {
  margin: left;
}

.pop-footer {
  display: flex;
  justify-content: flex-end;
  align-content: center;
  background-color: #f3f7f9;
  font-size: 0.875rem;
  border-radius: 0 0 3px 3px;
  padding: 15px;
  border-top: 1px solid #e9ecef;
}

.padding-pop {
  display: block;
  padding: 15px;
}

.popper-text {
  margin-bottom: 0.5rem;
  word-break: normal;
  text-align: left;
}
.archived-campaign-disable {
  pointer-events: none;
  background-color: var(--xpl-color-action-disabled-lm) !important;
  border-color: var(--xpl-color-action-disabled-lm) !important;
  color: var(--xpl-color-text-secondary-lm) !important;
}

.options-container:has(.add-contacts) {
  background-color: #ffffff;
  border: 0.5px solid #c1c1c1;
  border-radius: 10px;
}
</style>
