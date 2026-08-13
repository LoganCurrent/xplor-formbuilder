<template>
  <div>
    <BbCard>
      <div class="display-small">Enterprise</div>
      <BBForm>
        <BBFormItem>
          <div>Transform this Account into a Franchise Account (HQ)</div>
          <ApolloButton variant="secondary" size="sm" @click="transformHQ"
            >Transform into HQ</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard style="margin-top: 2rem">
      <div class="display-small">Real-time</div>
      <BBForm>
        <BBFormItem>
          <ApolloToggle
            v-model="realTime"
            @input="toggleRealTime"
            active-text="Enabled"
          />
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard
      style="margin-top: 2rem"
      v-if="
        $store.getters.isHQ &&
        $store.getters.featureFlags.multiLocationSyncToggle
      "
      data-test-multi-location-sync-card
    >
      <div class="display-small">Multi-location Sync</div>
      <BBForm>
        <BBFormItem>
          <ApolloToggle
            v-model="multiLocationSync"
            @input="toggleMultiLocationSync"
            active-text="Enabled"
          />
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard style="margin-top: 2rem" v-loading="isLoadingReplication">
      <div class="display-small">Replicating campaigns</div>
      <BBForm>
        <BBFormItem>
          <ApolloSelect
            v-model="target_account_id"
            filterable
            placeholder="Select an account"
            :choices="accountChoices"
            style="width: 100%"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton variant="primary" @click.stop="replicateAccount"
            >Replicate Campaigns</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard style="margin-top: 2rem">
      <div class="display-small">Pause All Campaigns</div>
      <BBForm>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="pauseAllCampaigns"
            :loading="loadingPause"
            >Pause All Campaigns in this Account</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard
      style="margin-top: 2rem; margin-bottom: 2rem"
      v-if="this.$store.getters.activeVendor === 'marianatek'"
      v-loading="isLoadingMTDeintegration"
    >
      <div
        class="display-small"
        style="margin-bottom: 22px"
        data-test-mt-location-deintegration
      >
        MarianaTek Locations Deintegration
      </div>
      <BBForm>
        <BBFormItem>
          <ApolloSelect
            v-model="deintegration_locations"
            @change="reset()"
            mode="multi"
            clearable
            placeholder="Select a location"
            :choices="locationChoices"
            style="width: 100%"
          />
          <ApolloCheckbox
            data-test-mt-location-deintegration-checkbox
            style="margin: 0.5rem; flex-direction: row"
            :disabled="linked_locations.length === 0"
            v-model="deintegrateAllLocations"
            >Select All Locations
          </ApolloCheckbox>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-test-mt-location-deintegration-button
            variant="primary"
            :disabled="deintegration_locations.length === 0"
            @click.stop="deintegrateLocations"
            >{{ deintergrateButtonText }}
          </ApolloButton>
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard
      style="margin-top: 2rem; margin-bottom: 2rem"
      v-loading="isLoadingGroupTemplateAssignments"
    >
      <div
        class="display-small"
        style="margin-bottom: 22px"
        data-test-group-assignments
      >
        Grant Campaign Template Access Groups
      </div>
      <div
        :class="[
          extendedAccessGroupList
            ? 'scrollable-card xpl-checkbox-radio-container'
            : 'xpl-checkbox-radio-container',
        ]"
      >
        <div
          class="xplor-check"
          v-for="group in template_access_groups"
          :key="group.group_id"
        >
          <input
            :data-test-group-checkbox="group.group_id"
            class="xpl-checkbox"
            :id="group.group_id"
            v-model="group.checked"
            type="checkbox"
          />
          <label
            :data-test-group-checkbox-label="group.group_name"
            style="cursor: default"
            class="xpl-label"
            for="id"
            >{{ group.group_name }}</label
          >
        </div>
      </div>
      <ApolloButton variant="primary" @click.stop="saveGroupTemplates()"
        >Save</ApolloButton
      >
    </BbCard>
    <BbCard
      style="margin-top: 2rem; margin-bottom: 2rem"
      v-loading="isLoadingGroupTemplateAssignmentsAll"
    >
      <div
        class="display-small"
        style="margin-bottom: 22px"
        data-test-group-assignments
      >
        Add All Templates from Access Groups to Account
      </div>
      <div
        :class="[
          extendedAccessGroupListAll
            ? 'scrollable-card xpl-checkbox-radio-container'
            : 'xpl-checkbox-radio-container',
        ]"
      >
        <div
          class="xplor-check"
          v-for="group in template_access_groups_all"
          :key="group.group_id"
        >
          <input
            :data-test-group-checkbox="group.group_id"
            class="xpl-checkbox"
            :id="group.group_id"
            v-model="group.checked"
            type="checkbox"
          />
          <label
            :data-test-group-checkbox-label="group.group_name"
            style="cursor: default"
            class="xpl-label"
            for="id"
            >{{ group.group_name }}</label
          >
        </div>
      </div>
      <ApolloButton variant="primary" @click.stop="saveGroupTemplatesAll()"
        >Create Campaigns</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      target_account_id: null,
      isLoadingReplication: false,
      loadingPause: false,
      realTime: this.$store.getters.contextAccount.real_time,
      multiLocationSync: false,
      accounts: [],
      account: this.$store.getters.contextAccount,
      kickOffCall: {
        date: '',
        person: '',
      },
      onboardingCall1: {
        date: '',
        person: '',
      },
      onboardingCall2: {
        date: '',
        person: '',
      },
      onboardingCall3: {
        date: '',
        person: '',
      },
      isLoadingMTDeintegration: false,
      linked_locations: [],
      deintegration_locations: [],
      deintegrateAllLocations: false,
      isLoadingGroupTemplateAssignments: false,
      isLoadingGroupTemplateAssignmentsAll: false,
      template_access_groups: [],
      template_access_groups_all: [],
    };
  },
  created() {
    this.fetchAccount();
    this.fetchMemberships();
    this.fetchGroupTemplateAssignments();
    this.fetchGroupTemplateAssignmentsAll();
    if (this.$store.getters.activeVendor === 'marianatek') {
      this.fetchLinkedLocations();
    }
  },
  watch: {
    deintegrateAllLocations(newVal) {
      if (newVal === true) {
        this.deintegration_locations = [];
        for (let i = 0; i < this.linked_locations.length; i++) {
          this.deintegration_locations.push(this.linked_locations[i].id);
        }
      }
    },
    deintegration_locations() {
      if (
        this.deintegration_locations.length === this.linked_locations.length
      ) {
        this.deintegrateAllLocations = true;
      }
    },
  },
  methods: {
    transformHQ() {
      const payload = {
        make_franchise: true,
      };

      api
        .enterpriseHelpers(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    pauseAllCampaigns() {
      const payload = {
        account_id: this.$store.getters.accountContextId,
      };
      this.$confirm('Are you sure?').then(() => {
        this.loadingPause = true;
        api
          .campaignPauseAll(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response });
            this.loadingPause = false;
          })
          .catch((err) => {
            this.loadingPause = false;
            this.$message({ type: 'error', message: err });
          });
      });
    },
    fetchMemberships() {
      api.getMemberships().then((response) => {
        this.accounts = response.memberships;
      });
    },
    toggleRealTime(value) {
      const realTimeState = this.$store.getters.contextAccount.real_time;
      this.$confirm(
        `Real-time is currently ${realTimeState ? 'enabled' : 'disabled'}. Are you sure you would like to ${realTimeState ? 'disable' : 'enable'} real-time?`
      )
        .then(() => {
          const currentAccountId = this.$store.getters.accountContextId;
          const payload = {
            real_time: value,
          };
          api
            .updateAccount(currentAccountId, payload)
            .then((response) => {
              this.$store.dispatch('refreshUser');
              // `refreshUser` only refreshes the session user; when the write
              // targeted a different URL account, re-validate it so
              // `contextAccount` (the toggle/confirm source) is not left stale.
              const sessionAccountId =
                this.$store.state.user?.current_account?.id;
              if (
                currentAccountId != null &&
                String(currentAccountId) !== String(sessionAccountId)
              ) {
                this.$store.dispatch('validateRouteAccount', {
                  accountId: currentAccountId,
                  refresh: true,
                });
              }
              this.$message({ type: 'success', message: response });
            })
            .catch((err) => {
              // switch the state back if the API call fails
              this.realTime = !value;
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {
          // switch the state back if user fails the confirmation dialog
          this.realTime = !value;
        });
    },
    toggleMultiLocationSync(value) {
      const message = value
        ? 'Multi-location Sync is currently disabled. Enable it to sync contacts across all locations?'
        : 'Multi-location Sync is currently enabled. Disable it to use primary location only for contact sync?';
      this.$confirm(message)
        .then(() => {
          const currentAccountId = this.$store.getters.accountContextId;
          const payload = { multi_location_sync: value };
          api
            .updateMultiLocationSync(currentAccountId, payload)
            .then((response) => {
              this.$store
                .dispatch('refreshUser')
                .then(() => {
                  this.$message({ type: 'success', message: response });
                })
                .catch((err) => {
                  this.$message({
                    type: 'error',
                    caption: 'Setting updated but refresh failed.',
                    message: err,
                  });
                });
            })
            .catch((err) => {
              this.multiLocationSync = !value;
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {
          this.multiLocationSync = !value;
        });
    },
    replicateAccount() {
      this.isLoadingReplication = true;
      const payload = {
        target_account_id: this.target_account_id,
      };
      api
        .replicateAccount(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.isLoadingReplication = false;
        })
        .catch((err) => {
          this.isLoadingReplication = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchAccount() {
      api.getCurrentAccount().then((response) => {
        const account = response.account;
        const metadata = JSON.parse(account.metadata);
        this.multiLocationSync = !!metadata.multi_location_sync;

        // eslint-disable-next-line
        for (const step in metadata) {
          // eslint-disable-next-line
          if (metadata.hasOwnProperty(step) && step === 'onboarding') {
            if (Object.keys(metadata[step])[0] === 'kickoff') {
              this.kickOffCall = metadata[step].kickoff;
            }

            if (Object.keys(metadata[step])[0] === 'onboarding1') {
              this.onboardingCall1 = metadata[step].onboarding1;
            }

            if (Object.keys(metadata[step])[0] === 'onboarding2') {
              this.onboardingCall2 = metadata[step].onboarding2;
            }

            if (Object.keys(metadata[step])[0] === 'onboarding3') {
              this.onboardingCall3 = metadata[step].onboarding3;
            }
          }
        }
      });
    },
    saveStep(step, event) {
      const target = event.srcElement || event.target;
      target.disabled = true;
      const payload = {
        onboarding: true,
      };
      if (step === 'kickoff') {
        payload.onboarding_payload = {
          kickoff: this.kickOffCall,
        };
      }
      if (step === 'onboarding1') {
        payload.onboarding_payload = {
          onboarding1: this.onboardingCall1,
        };
      }
      if (step === 'onboarding2') {
        payload.onboarding_payload = {
          onboarding2: this.onboardingCall2,
        };
      }
      if (step === 'onboarding3') {
        payload.onboarding_payload = {
          onboarding3: this.onboardingCall3,
        };
      }

      api
        .updateAccount(this.$store.getters.accountContextId, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          target.disabled = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    async fetchLinkedLocations() {
      this.isLoadingMTDeintegration = true;
      try {
        const response = await api.getMTLinkedLocations();
        this.linked_locations = response.locations;
      } catch {
        this.$message({ type: 'error', message: 'Failed to load locations.' });
      }
      this.isLoadingMTDeintegration = false;
    },
    async deintegrateLocations() {
      const payload = {
        location_ids: this.deintegration_locations,
      };
      this.isLoadingMTDeintegration = true;
      try {
        const response = await api.deintegrateAccountLocations(
          this.$store.getters.accountContextId,
          payload
        );
        this.$message({ type: 'success', message: response.message });
        this.deintegration_locations = [];
        this.fetchLinkedLocations().then(() => {});
        this.isLoadingMTDeintegration = false;
      } catch (err) {
        this.$message({
          type: 'error',
          message: err,
          caption: 'Failed to deintegrate locations',
        });
      }
      this.isLoadingMTDeintegration = false;
    },
    reset() {
      if (
        this.deintegration_locations.length !== this.linked_locations.length
      ) {
        this.deintegrateAllLocations = false;
      }
    },
    async fetchGroupTemplateAssignments() {
      this.isLoadingGroupTemplateAssignments = true;
      try {
        const response = await api.getCampaignTemplateGroup();
        let mixed_groups = response.available_groups || [];
        mixed_groups.push(
          ...response.current_access_groups.map((g) => {
            return {
              ...g,
              checked: true,
            };
          })
        );
        this.template_access_groups = mixed_groups;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingGroupTemplateAssignments = false;
    },
    async fetchGroupTemplateAssignmentsAll() {
      this.isLoadingGroupTemplateAssignmentsAll = true;
      try {
        const response = await api.getCampaignTemplateGroup();

        let mixed_groups_all = response.available_groups || [];
        mixed_groups_all.push(
          ...response.current_access_groups.map((g) => {
            return {
              ...g,
              checked: false,
            };
          })
        );
        this.template_access_groups_all = mixed_groups_all;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingGroupTemplateAssignmentsAll = false;
    },
    async saveGroupTemplates() {
      this.isLoadingGroupTemplateAssignments = true;
      const payload = {
        campaign_template_access_group_ids: this.template_access_groups
          .filter((g) => g.checked)
          .map((g) => g.group_id),
      };
      try {
        const response = await api.updateCampaignTemplateGroup(payload);
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingGroupTemplateAssignments = false;
    },
    async saveGroupTemplatesAll() {
      this.isLoadingGroupTemplateAssignmentsAll = true;
      const payload = {
        group_id: this.template_access_groups_all
          .filter((g) => g.checked)
          .map((g) => g.group_id),
        account_id: this.$store.getters.accountContextId,
      };
      try {
        const response = await api.saveCampaignTemplateAll(payload);
        this.$message({ type: 'success', message: response });
        this.fetchGroupTemplateAssignmentsAll();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingGroupTemplateAssignmentsAll = false;
    },
  },
  computed: {
    accountChoices() {
      return this.accounts.map((account) => ({
        label: account.name,
        value: account.id,
      }));
    },
    locationChoices() {
      return this.linked_locations.map((location) => ({
        label: location.name,
        value: location.id,
      }));
    },
    deintergrateButtonText() {
      return this.deintegration_locations.length ===
        this.linked_locations.length &&
        this.deintegration_locations.length !== 0
        ? 'Remove Integration'
        : 'Remove Locations';
    },
    extendedAccessGroupList() {
      return this.template_access_groups.length > 15;
    },
    extendedAccessGroupListAll() {
      return this.template_access_groups_all.length > 15;
    },
  },
};
</script>
<style lang="scss" scoped>
.datepicker {
  display: block;
}

.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}
.xpl-checkbox-radio-container {
  flex-direction: column;
}
.xplor-check {
  display: flex;
  padding-left: 8px;
}

.scrollable-card {
  height: 600px;
  overflow-y: scroll;
}
</style>
