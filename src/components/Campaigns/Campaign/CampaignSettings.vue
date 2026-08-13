<template>
  <div>
    <div class="nav-subheader" v-if="campaign">
      <div class="nav-inner">
        <router-link :to="'/campaigns/' + campaign.uuid" class="go-back"
          ><ApolloIcon icon="chevron-left" /> Go Back</router-link
        >
        <div class="name">
          {{ campaign.name }}
        </div>
        <span></span>
      </div>
    </div>

    <div class="campaign-container" v-if="campaign">
      <h1>Auto-Campaign Settings</h1>

      <BbCard class="bb-card">
        <div class="v2__heading">Contacts Exit Settings</div>
        <BBForm>
          <BBFormItem>
            <ApolloCheckbox
              v-model="campaign.metadata.contacts_expire"
              label="Remove if a contact is in the campaign after a certain amount of days"
            />
          </BBFormItem>
          <BBFormItem v-if="campaign.metadata.contacts_expire">
            <div>
              Remove after
              <ApolloNumberInput
                v-model.number="campaign.metadata.contacts_expire_days"
                :min="1"
                :showControls="true"
              />
              days of being in this campaign
            </div>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              :loading="loading"
              @click.prevent="saveExitRule"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>

      <BbCard
        class="bb-card"
        v-if="
          campaign.metadata.reentry ||
          $store.getters.featureFlags.campaignReentryEnabled
        "
      >
        <div
          campaign-reentry
          class="v2__heading"
          style="display: flex; align-items: center"
        >
          Campaign Re-Entry
          <span class="pill pill-secondary" style="margin-left: 0.5rem"
            >BETA</span
          >
        </div>
        <BBForm>
          <BBFormItem>
            <ApolloCheckbox v-model="campaign.metadata.reentry"
              >Allow Contacts to re-enter this campaign after a certain amount
              of days</ApolloCheckbox
            >
          </BBFormItem>
          <BBFormItem v-if="campaign.metadata.reentry">
            <div>
              Allow contacts to re-enter this Campaign after
              <ApolloNumberInput
                v-model.number="campaign.metadata.reentry_days"
                :min="1"
              />
              days
            </div>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              :loading="loading"
              @click.prevent="saveReentry"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>

      <BbCard class="bb-card">
        <div class="v2__heading">Export Campaign Data</div>
        <BBForm>
          <BBFormItem>
            <label>Which segment of this Campaign do you want to export?</label>
            <ApolloChoicelist
              v-model="export_type"
              name="export_type"
              data-testid="export-type"
              :choices="[
                { label: 'In Automation', value: 'enrolled' },
                { label: 'All Time', value: 'all' },
                { label: 'Goals', value: 'goals' },
              ]"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              :loading="exportLoading"
              @click.stop="exportCampaign"
              >Export</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>

      <BbCard class="bb-card" v-if="$store.getters.isBrandBotAdmin">
        <div class="v2__heading" style="display: flex; align-items: center">
          Copy Campaigns
        </div>
        <BBForm>
          <BBFormItem>
            <label>Choose a target account to copy this campaign into</label>
            <ApolloSelect
              v-model="target_account_id"
              filterable
              placeholder="Select an account"
              style="width: 100%"
              :choices="accountChoices"
            />
            <div class="small text-muted">
              This campaign will be copied fully (minus contacts) and will have
              the same name with 'Copy' appended.
            </div>
          </BBFormItem>
          <ApolloButton
            variant="primary"
            @click.prevent="replicateCampaign"
            :disabled="!target_account_id"
            :loading="replicateLoading"
            >Copy Campaign Over</ApolloButton
          >
        </BBForm>
      </BbCard>

      <BbCard class="bb-card" v-if="$store.getters.isStaff">
        <div class="v2__heading">Admin</div>
        <BBForm>
          <BBFormItem>
            <ApolloCheckbox
              v-model="campaign.metadata.day_lookup"
              @update:modelValue="toggleDayLookup"
            >
              Toggle Day lookup
            </ApolloCheckbox>
          </BBFormItem>
        </BBForm>
      </BbCard>

      <BbCard class="bb-card" v-if="$store.getters.isStaff">
        <div class="v2__heading mb-3">Campaign Tools</div>
        <BBForm @submit.prevent>
          <BBFormItem>
            <label
              >Click below to run all goals of this campaign manually</label
            >
            <ApolloButton
              variant="primary"
              @click.stop="campaignRunGoals"
              :loading="runGoalsLoading"
              >Run Goals</ApolloButton
            >
          </BBFormItem>
          <BBFormItem>
            <label>Click below to run the campaign enrollment manually</label>
            <ApolloButton
              variant="primary"
              @click.stop="campaignRunEnrollment"
              :loading="runEnrollmentLoading"
              >Run Enrollment</ApolloButton
            >
          </BBFormItem>
          <div v-if="$store.getters.featureFlags.abilityToRunAutoItems">
            <BBFormItem
              :data-test="`auto-item-${item.type}`"
              v-for="item in autoItems"
              :key="item.type"
            >
              <label>{{ item.label }}</label>
              <ApolloButton
                :data-test="`run-auto-item-${item.type}`"
                variant="primary"
                @click.stop="campaignRunAutoItems(item.type)"
                :loading="
                  runAutoItemsLoading && currentAutoItemsType === item.type
                "
                >{{ item.text }}</ApolloButton
              >
            </BBFormItem>
          </div>
        </BBForm>
      </BbCard>
      <BbCard class="bb-card" v-if="$store.getters.isStaff">
        <div
          v-if="bufferList.total > 0"
          class="v2__heading"
          style="margin-bottom: 1rem"
        >
          Buffer List ({{ $filters.prettyNumber(bufferList.total) }})
        </div>
        <h6
          class=""
          style="margin-bottom: 1rem"
          v-if="dev_condition_contacts > 0 && $store.getters.isBrandBotAdmin"
        >
          Added By Dev Condition ({{
            $filters.prettyNumber(dev_condition_contacts)
          }})
        </h6>
        <div style="margin-bottom: 2rem">
          <ApolloButton
            variant="primary"
            state="warning"
            @click.stop="clearBuffer"
            >Clear the buffer list</ApolloButton
          >
        </div>
        <BrandbotTable
          :data="bufferData || []"
          row-key="uuid"
          style="width: 100%"
          :showSkeletonLoading="bufferListLoading"
        >
          <!-- Contact -->
          <BrandbotTableColumn prop="email" label="Contact">
            <template #default="scope">
              <ApolloBadge
                v-if="
                  scope.row.dev_condition_version &&
                  $store.getters.isBrandBotAdmin
                "
                variant="error"
                >DEV</ApolloBadge
              >
              <a :href="'/contacts/' + scope.row.uuid" target="_blank">{{
                scope.row.email
              }}</a>
            </template>
          </BrandbotTableColumn>

          <!-- Added -->
          <BrandbotTableColumn prop="created_at" label="Added">
            <template #default="scope">
              {{ $filters.humanDateTime(scope.row.created_at, false) }}
            </template>
          </BrandbotTableColumn>

          <!-- Actions -->
          <BrandbotTableColumn fixed="right" align="right">
            <template #header>
              <ApolloInput v-model="search" size="mini" placeholder="Search" />
            </template>
            <template #default="scope">
              <ApolloButton
                variant="primary"
                state="warning"
                @click.stop="removeFromBuffer(scope.row.id_buffer)"
                >Delete</ApolloButton
              >
            </template>
          </BrandbotTableColumn>
        </BrandbotTable>
        <div style="margin-top: 2rem">
          <ApolloPagination
            :totalItems="bufferList.total"
            :rowsPerPage="bufferList.per_page"
            :currentPage="page"
            @pageChange="currentPage"
          />
        </div>
      </BbCard>

      <BbCard
        class="bb-card"
        v-if="
          !campaignChangeEventsLoading &&
          ($store.getters.isBrandBotAdmin || $store.getters.isCampaignSuperUser)
        "
      >
        <div class="v2__heading" style="margin-bottom: 1rem">
          Campaign Events
        </div>

        <BrandbotTable :data="filteredCampaignChangeEvents" style="width: 100%">
          <BrandbotTableColumn label="Name">
            <template #default="scope">
              {{ scope.row.full_name }}
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn label="Email">
            <template #default="scope">
              {{ scope.row.email }}
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn label="Event Type">
            <template #default="scope">
              {{ scope.row.event_type }}
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn label="Event Date">
            <template #default="scope">
              {{ $filters.humanDateTime(scope.row.event_date.date, false) }}
            </template>
          </BrandbotTableColumn>
        </BrandbotTable>
        <div class="campaign-events-footer" style="margin-top: 2rem">
          <a
            href="#"
            class="xpl-button xpl-button--secondary"
            v-if="loadMoreChangeEventsButtonVisibility"
            @click.prevent="loadMore"
            >Load more</a
          >
        </div>
      </BbCard>
      <BbCard class="bb-card" v-if="$store.getters.isBrandBotAdmin">
        <div class="create-campaign-template-header">
          Create Auto-Campaign Template
        </div>
        <BBForm>
          <BBFormItem>
            <label>Template Name</label>
            <ApolloInput
              type="text"
              v-model="template_group_save_data.name"
              placeholder=" Template Name"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Description</label>
            <ApolloInput
              type="text"
              v-model="template_group_save_data.campaign_description"
              placeholder="Campaign Description"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Access Group</label>
            <ApolloSelect
              :loading="isLoadingGroupTemplate"
              v-model="template_group_save_data.template_group_id"
              filterable
              placeholder="Select an access group"
              style="width: 100%"
              :choices="accessGroupChoices"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Purpose</label>
            <ApolloSelect
              :loading="isLoadingTemplatePurposes"
              v-model="template_group_save_data.email_purpose_id"
              filterable
              placeholder="Select a purpose"
              style="width: 100%"
              :choices="purposeChoices"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Suite</label>
            <ApolloSelect
              :loading="isLoadingTemplateSuites"
              v-model="template_group_save_data.email_suite_id"
              filterable
              placeholder="Select a suite"
              style="width: 100%"
              value-key="id"
              :choices="suiteChoices"
            />
          </BBFormItem>
          <ApolloButton variant="primary" @click.prevent="saveTemplate"
            >Create</ApolloButton
          >
        </BBForm>
      </BbCard>
    </div>
  </div>
</template>
<script>
// bbe-2617 - fixed per_page
//
import * as api from '@/api';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

export default {
  props: ['uuid'],
  components: {
    ApolloPagination,
  },
  data() {
    return {
      franchisees: [],
      franchise_type: 'standard',
      loading: false,
      target_account_id: null,
      accounts: [],
      campaign: null,
      bufferList: [],
      bufferListLoading: false,
      search: '',
      page: 1,
      runEnrollmentLoading: false,
      runGoalsLoading: false,
      replicateLoading: false,
      export_type: 'enrolled',
      exportLoading: false,
      dev_condition_contacts: 0,
      campaignChangeEventsLoading: true,
      campaignChangeEvents: null,
      campaignChangeEventsSize: 5,
      loadMoreChangeEventsButtonVisibility: null,
      filteredCampaignChangeEvents: null,
      template_group_save_data: {
        name: '',
        campaign_description: '',
        template_group_id: '',
        email_purpose_id: '',
        email_suite_id: '',
      },
      isLoadingGroupTemplate: false,
      template_access_groups: [],
      isLoadingTemplatePurposes: false,
      template_purposes: [],
      isLoadingTemplateSuites: false,
      template_suites: [],
      runAutoItemsLoading: false,
      currentAutoItemsType: '',
      autoItems: [
        {
          label: 'Click below to run all items of this campaign manually',
          type: 'campaign-items',
          text: 'Run Campaign Items',
        },
        {
          label: 'Click below to run SMS of this campaign manually',
          type: 'auto-sms',
          text: 'Run Campaign SMS',
        },
        {
          label: 'Click below to run Emails of this campaign manually',
          type: 'auto-emails',
          text: 'Run Campaign Emails',
        },
        {
          label: 'Click below to run behavior of this campaign manually',
          type: 'items-behavior',
          text: 'Run Campaign Behavior',
        },
      ],
    };
  },
  created() {
    this.fetchCampaign();
    this.fetchMemberships();
    this.fetchGroupTemplateAssignments();
    this.fetchTemplatePurposes();
    this.fetchTemplateSuites();
  },
  computed: {
    accountChoices() {
      return this.accounts.map((account) => ({
        label: account.name,
        value: account.id,
      }));
    },
    accessGroupChoices() {
      return this.template_access_groups.map((group) => ({
        label: group.group_name,
        value: group.group_id,
      }));
    },
    purposeChoices() {
      return this.template_purposes.map((purpose) => ({
        label: purpose.name,
        value: purpose.id,
      }));
    },
    suiteChoices() {
      return this.template_suites.map((suite) => ({
        label: suite.name,
        value: suite.id,
      }));
    },
    bufferData() {
      if (this.search?.length) {
        return this.bufferList.data.filter(
          (c) => c.email.indexOf(this.search.toLowerCase()) > -1
        );
      }

      return this.bufferList.data;
    },
  },
  methods: {
    exportCampaign() {
      const payload = {
        campaign_id: this.campaign.id,
        export_type: this.export_type,
      };
      this.exportLoading = true;
      api
        .exportCampaignData(payload)
        .then((response) => {
          this.exportLoading = false;
          this.$message({ type: 'success', message: 'Downloading...' });
          const url = window.URL.createObjectURL(new Blob([response]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', 'export.csv');
          link.click();
          window.URL.revokeObjectURL(url);
        })
        .catch(() => {
          this.exportLoading = false;
          this.$message({
            type: 'error',
            message:
              'We are having issues exporting your data. Please try again later.',
          });
        });
    },
    campaignRunGoals() {
      this.runGoalsLoading = true;
      api
        .campaignRunGoals({ campaign_id: this.campaign.id })
        .then((response) => {
          this.runGoalsLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.runGoalsLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    campaignRunEnrollment() {
      this.runEnrollmentLoading = true;
      api
        .campaignRunEntry({ campaign_id: this.campaign.id })
        .then((response) => {
          this.runEnrollmentLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.runEnrollmentLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    campaignRunAutoItems(type) {
      this.runAutoItemsLoading = true;
      this.currentAutoItemsType = type;
      api
        .campaignRunAutoItems({ campaign_id: this.campaign.id }, type)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.runAutoItemsLoading = false;
          this.currentAutoItemsType = '';
        });
    },
    toggleDayLookup() {
      this.loading = true;

      api
        .updateCampaign(this.campaign.id, {
          day_lookup: this.campaign.metadata.day_lookup,
        })
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          // Rollback the change if the API call fails
          this.campaign.metadata.day_lookup =
            !this.campaign.metadata.day_lookup;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    fetchMemberships() {
      if (this.$store.getters.contextAccount.franchise) {
        api
          .getChildrenAccounts()
          .then((response) => {
            this.accounts = response.children;
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      } else {
        api.getMemberships().then((response) => {
          this.accounts = response.memberships;
        });
      }
    },
    fetchDebug() {
      if (!this.campaign) {
        return;
      }

      this.bufferListLoading = true;

      api
        .campaignDebug({ campaign_id: this.campaign.id }, this.page)
        .then((response) => {
          this.bufferList = response.buffer;
          this.dev_condition_contacts =
            this.bufferList.data[0]?.dev_condition_total;
        })
        .finally(() => {
          this.bufferListLoading = false;
        });
    },
    removeFromBuffer() {
      this.$confirm(
        'This will permanently remove this contact from the buffer list and allow them to be enrolled.',
        'Danger',
        {
          confirmButtonText: 'Yes',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      ).then(() => {
        this.$message({
          type: 'error',
          message: 'This feature is not yet available.',
        });
      });
    },
    clearBuffer() {
      this.$confirm(
        'This will permanently delete the full buffer list. Continue?',
        'Danger',
        {
          confirmButtonText: 'Yes',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      ).then(() => {
        this.callClearBuffer();
      });
    },
    callClearBuffer() {
      const payload = {
        campaign_id: this.campaign.id,
      };
      api
        .campaignDebugClearBuffer(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchCampaign() {
      api.getCampaign(this.uuid, this.page).then((response) => {
        this.campaign = response.campaign;
        if (this.campaign?.id) {
          this.fetchCampaignChangeEvents();
        }
        if (this.$store.getters.isStaff) {
          this.fetchDebug();
        }
      });
    },
    nextPage() {
      this.page += 1;
      this.fetchDebug();
    },
    prevPage() {
      this.page = this.page - 1;
      this.fetchDebug();
    },
    currentPage(page) {
      this.page = page;
      this.fetchDebug();
    },
    saveReentry() {
      const payload = {
        reentry: this.campaign.metadata.reentry,
        reentry_days: this.campaign.metadata.reentry_days,
      };
      this.loading = true;
      api
        .updateCampaign(this.campaign.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    saveExitRule() {
      const payload = {
        contacts_expire: this.campaign.metadata.contacts_expire,
        expiration_days: this.campaign.metadata.contacts_expire_days,
      };

      this.loading = true;

      api
        .updateCampaign(this.campaign.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    replicateCampaign() {
      const payload = {
        campaign_id: this.campaign.id,
        target_account_id: this.target_account_id,
      };

      this.replicateLoading = true;

      api
        .replicateCampaign(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.target_account_id = null;
          this.replicateLoading = false;
        })
        .catch((err) => {
          this.replicateLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    async fetchCampaignChangeEvents() {
      const params = {
        campaign_id: this.campaign.id,
        page_size: this.campaignChangeEventsSize + 1,
        pull_items: 0,
      };

      try {
        const response = await api.getCampaignChangeEvents(params);
        const changeEventsLength = response.data?.length;

        if (changeEventsLength >= this.campaignChangeEventsSize + 1) {
          this.loadMoreChangeEventsButtonVisibility = true;
          const changeEvents = response.data;
          changeEvents.pop();
          this.filteredCampaignChangeEvents = changeEvents;
        } else if (changeEventsLength <= this.campaignChangeEventsSize) {
          this.loadMoreChangeEventsButtonVisibility = false;
          this.filteredCampaignChangeEvents = response.data;
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.campaignChangeEventsLoading = false;
    },
    loadMore() {
      this.campaignChangeEventsSize += 50;
      this.fetchCampaignChangeEvents();
    },
    async saveTemplate() {
      const payload = {
        campaign_id: this.campaign.id.toString(),
        email_purpose_id: this.template_group_save_data.email_purpose_id,
        email_suite_id: this.template_group_save_data.email_suite_id,
        name: this.template_group_save_data.name,
        description: this.template_group_save_data.campaign_description,
        group_id: this.template_group_save_data.template_group_id,
      };
      try {
        const response = await api.saveCampaignTemplate(payload);
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.template_group_save_data = {
        name: '',
        campaign_description: '',
        template_group_id: '',
        email_purpose_id: '',
        email_suite_id: '',
      };
    },
    async fetchGroupTemplateAssignments() {
      this.isLoadingGroupTemplates = true;
      try {
        const response = await api.getCampaignTemplateGroup();
        this.template_access_groups = response.current_access_groups;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingGroupTemplate = false;
    },
    async fetchTemplatePurposes() {
      this.isLoadingTemplatePurposes = true;
      try {
        const response = await api.templatePurposes();
        this.template_purposes = response.purposes;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingTemplatePurposes = false;
    },
    async fetchTemplateSuites() {
      this.isLoadingTemplateSuites = true;
      try {
        const response = await api.templateSuites();
        this.template_suites = response.suites;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoadingTemplateSuites = false;
    },
  },
};
</script>
<style lang="scss" scoped>
.nav-inner {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-inner .name {
  display: flex;
  align-items: center;
}

.campaign-container {
  max-width: 73.75rem;
  margin: auto;
  padding-top: 2rem;
  padding-left: 4rem;
  padding-right: 4rem;
  padding-bottom: 4rem;
}

.campaign-container h1 {
  font-size: 1.625rem;
  line-height: 1.23;
  color: #1d364b;
  margin-bottom: 1.5rem;
}

.card.exit .card-body > div .icon {
  margin-right: 0.5rem;
}

.card.exit .card-body > div a {
  font-size: 0.75rem;
  font-style: italic;
  text-decoration: underline;
  color: rgb(139, 155, 172);
}

.card.exit .card-body .options-inner {
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(29, 54, 75);
}

.card.exit .card-body .options-inner input {
  margin-left: 0.75rem;
  margin-right: 0.75rem;
}

.card.exit .card-body label {
  cursor: pointer;
}

.form-inline {
  align-items: flex-start;
  flex-direction: column;
}

.bb-card + .bb-card {
  margin-top: 2rem;
}
.campaign-events-footer {
  display: flex;
  justify-content: center;
}

.create-campaign-template-header {
  color: #000;
  text-align: center;
  font-size: 16px;
  font-style: normal;
  font-weight: 800;
  line-height: 24px;
}

::v-deep(.bb-form-item) {
  display: flex;
  flex-direction: column;
}

button {
  max-width: fit-content;
}

label {
  cursor: default;
}
form label {
  font-weight: unset;
}
</style>
