<template>
  <main class="bb-main" v-loading="!program">
    <router-link to="/apps/sheer-id" class="go-back"
      ><ApolloIcon icon="chevron-left" /> Go Back</router-link
    >
    <div class="bb-row program-name">
      <div class="bb-col" style="width: 83.33%" v-if="program">
        <span @click="toggleEditName" v-if="!editName">{{ program.name }}</span>
        <span @keyup.enter="toggleEditName"
          ><ApolloInput
            v-if="editName"
            focus="true"
            ref="editName"
            v-model="program.name"
        /></span>
        <div class="input-helper" v-if="editName">Press Enter to save</div>
      </div>
      <div style="width: 16.67%" class="text-right bb-col">
        <ApolloPopover position="top-left" display="arrow">
          <template #trigger>
            <span>
              <ApolloButton variant="secondary">Options</ApolloButton>
            </span>
          </template>
          <div class="bb-button-dropdown-content">
            <ApolloDropdownOption :onClick="() => handleCommand('delete')">
              <span class="text-danger">Delete</span>
            </ApolloDropdownOption>
          </div>
        </ApolloPopover>
      </div>
    </div>

    <div class="bb-row top-banner" v-if="program">
      <div class="bb-col" style="width: 100%">
        <BbCard :class="['bb-card', program.enabled ? '' : 'inactive']">
          <div class="inner">
            <span v-if="program.enabled">This Program is currently active</span>
            <span v-if="!program.enabled"
              >This Program is currently NOT ACTIVE</span
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeProgramStatus"
              :loading="loadingProgram"
              v-if="program.enabled"
              >Turn Off This Program</ApolloButton
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeProgramStatus"
              :loading="loadingProgram"
              v-if="!program.enabled"
              >Turn On This Program</ApolloButton
            >
          </div>
        </BbCard>
      </div>
    </div>

    <div class="analytics">
      <div class="bb-row name">
        <div class="bb-col" style="width: 100%">Program Analytics</div>
      </div>
      <div class="bb-row cards">
        <div class="bb-col" style="width: 29.17%">
          <BbCard :class="['bb-card', tables.all ? 'active' : '']">
            <div class="card-inner" @click="toggleStats('all')">
              <span>SheerID Verifications</span>
              <span class="number">{{ $filters.prettyNumber(stats.all) }}</span>
            </div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 29.17%; margin-left: 4.17%">
          <BbCard :class="['bb-card', tables.found ? 'active' : '']">
            <div class="card-inner" @click="toggleStats('found')">
              <span>Found Match</span>
              <span class="number">{{
                $filters.prettyNumber(stats.found)
              }}</span>
            </div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 33.33%; margin-left: 4.17%">
          <BbCard :class="['bb-card', tables.notFound ? 'active' : '']">
            <div class="card-inner" @click="toggleStats('notFound')">
              <span>Did Not Find Match</span>
              <span class="number">{{
                $filters.prettyNumber(stats.notFound)
              }}</span>
            </div>
          </BbCard>
        </div>
      </div>
      <div
        style="margin-top: 1rem"
        v-if="tables.all || tables.found || tables.notFound"
      >
        <div class="bb-col" style="width: 100%">
          <BbCard class="bb-card">
            <BrandbotTable
              :data="stats.details"
              :showSkeletonLoading="loadingDetails"
            >
              <BrandbotTableColumn prop="email" label="Email" />
              <BrandbotTableColumn prop="created_at" label="Date">
                <template #default="scope">
                  {{ $filters.humanDateTime(scope.row.created_at) }}
                </template>
              </BrandbotTableColumn>
            </BrandbotTable>
          </BbCard>
        </div>
      </div>
    </div>

    <div class="settings" v-if="program && program.settings">
      <div class="bb-row name">
        <div class="bb-col" style="width: 100%">Settings</div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 100%">
          <BbCard class="bb-card" v-loading="loadingSettings">
            <BBForm>
              <BBFormItem>
                <label>SheerID Program ID</label>
                <ApolloInput
                  v-model="program.settings.program_id"
                  placeholder="SheerID Program ID"
                />
              </BBFormItem>
              <BBFormItem>
                <label
                  >If successfully verified, apply this Mariana Tek User
                  Tag</label
                >
                <ApolloSelect
                  v-model="program.settings.mt_user_tag_id"
                  style="width: 100%"
                  placeholder="User Tag"
                  :choices="mtUserTagChoices"
                />
              </BBFormItem>
              <BBFormItem>
                <ApolloButton variant="primary" @click="saveSettings"
                  >Save Changes</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </BbCard>
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 100%">
          <BbCard class="bb-card" v-loading="loadingSettings">
            <div class="option">Successful Verification</div>
            <div class="inner-option">
              <ApolloCheckbox v-model="program.settings.success.email.active" />
              Send an Email
              <BBForm v-if="program.settings.success.email.active">
                <BBFormItem>
                  <div style="margin-top: 1rem">
                    <ApolloChoicelist
                      v-model="program.settings.success.email.filter"
                      name="success_email_filter"
                      @change="
                        program.settings.success.email.template_id = null
                      "
                      :choices="templateFilterChoices"
                    />
                  </div>
                  <label>Use the following template</label>
                  <ApolloSelect
                    v-model="program.settings.success.email.template_id"
                    style="width: 100%"
                    :choices="successTemplateChoices"
                  />
                </BBFormItem>
              </BBForm>
            </div>
            <div class="inner-option">
              <ApolloCheckbox v-model="program.settings.success.sms.active" />
              Send a text message
              <BBForm v-if="program.settings.success.sms.active">
                <BBFormItem>
                  <label>Use the following message</label>
                  <ApolloInput
                    multiline
                    v-model="program.settings.success.sms.body"
                  />
                </BBFormItem>
                <BBFormItem>
                  <ProgramPersonalizations />
                </BBFormItem>
              </BBForm>
            </div>

            <div class="inner-option">
              <ApolloButton variant="primary" @click="saveSettings"
                >Save Changes</ApolloButton
              >
            </div>
          </BbCard>
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 100%">
          <BbCard class="bb-card" v-loading="loadingSettings">
            <div class="option">Match Not Found</div>
            <div class="inner-option">
              <ApolloCheckbox v-model="program.settings.failure.email.active" />
              Send an Email
              <BBForm v-if="program.settings.failure.email.active">
                <BBFormItem>
                  <div style="margin-top: 1rem">
                    <ApolloChoicelist
                      v-model="program.settings.failure.email.filter"
                      name="failure_email_filter"
                      @change="
                        program.settings.failure.email.template_id = null
                      "
                      :choices="templateFilterChoices"
                    />
                  </div>
                  <label>Use the following template</label>
                  <ApolloSelect
                    v-model="program.settings.failure.email.template_id"
                    style="width: 100%"
                    :choices="failureTemplateChoices"
                  />
                </BBFormItem>
              </BBForm>
            </div>
            <div class="inner-option">
              <ApolloCheckbox v-model="program.settings.failure.sms.active" />
              Send a text message
              <BBForm v-if="program.settings.failure.sms.active">
                <BBFormItem>
                  <label>Use the following message</label>
                  <ApolloInput
                    multiline
                    v-model="program.settings.failure.sms.body"
                  />
                </BBFormItem>
                <BBFormItem>
                  <ProgramPersonalizations />
                </BBFormItem>
              </BBForm>
            </div>

            <div class="inner-option">
              <ApolloButton variant="primary" @click="saveSettings"
                >Save Changes</ApolloButton
              >
            </div>
          </BbCard>
        </div>
      </div>
    </div>
  </main>
</template>
<script>
import {
  getSheerIDProgram,
  updateSheerIDProgram,
  getSheerIDTemplates,
  MTUserTags,
  getSheerIDProgramStats,
  getSheerIDProgramStatsDetails,
  deleteSheerIDProgram,
} from '@/api';
import ProgramPersonalizations from './ProgramPersonalizations.vue';

export default {
  components: {
    ProgramPersonalizations,
  },
  props: ['uuid'],
  data() {
    return {
      showDetails: false,
      loadingDetails: false,
      loadingSettings: false,
      loadingProgram: false,
      program: null,
      editName: false,
      stats: {
        all: 0,
        found: 0,
        notFound: 0,
        details: [],
      },
      tables: {
        all: false,
        found: false,
        notFound: false,
      },
      mt_user_tags: [],
      success_templates: [],
      failure_templates: [],
    };
  },
  computed: {
    mtUserTagChoices() {
      return this.mt_user_tags.map((item) => ({
        label: item.name,
        value: item.id,
      }));
    },
    templateFilterChoices() {
      return [
        { label: 'Saved Templates', value: 'saved' },
        {
          label: `${this.$store.getters.brandName} Templates`,
          value: 'brandbot',
        },
      ];
    },
    successTemplateChoices() {
      return this.success_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
    failureTemplateChoices() {
      return this.failure_templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
  },
  created() {
    this.fetchProgram();
    this.fetchMTUserTags();
    this.fetchStats();
  },
  watch: {
    // eslint-disable-next-line
    'program.settings.success.email.filter': function (newVal, oldVal) {
      if (!oldVal) {
        return;
      }
      this.fetchTemplates('success', newVal);
    },
    // eslint-disable-next-line
    'program.settings.failure.email.filter': function (newVal, oldVal) {
      if (!oldVal) {
        return;
      }
      this.fetchTemplates('failure', newVal);
    },
  },
  methods: {
    handleCommand(command) {
      if (command === 'delete') {
        this.$confirm(
          'Are you sure you want to delete this Program? Doing so will prevent any verifications from receiving {{$store.getters.brandName}} powered messaging.'
        )
          .then(() => {
            this.deleteProgram();
          })
          .catch(() => {});
      }
    },
    deleteProgram() {
      deleteSheerIDProgram(this.program.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.$router.push('/apps/sheer-id');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleEditName() {
      this.editName = !this.editName;

      if (!this.editName) {
        this.editProgram();
      }
    },
    editProgram() {
      const payload = {
        name: this.program.name,
      };
      updateSheerIDProgram(this.program.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => this.$message({ type: 'error', message: err }));
    },
    toggleStats(stat) {
      this.stats.details = [];
      this.tables[stat] = !this.tables[stat];
      Object.keys(this.tables).forEach((k) => {
        if (k !== stat) {
          this.tables[k] = false;
        }
      });

      if (!this.tables[stat]) {
        return;
      }

      this.loadingDetails = true;
      getSheerIDProgramStatsDetails(this.uuid, stat)
        .then((response) => {
          this.loadingDetails = false;
          this.stats.details = response.details;
        })
        .catch((err) => {
          this.loadingDetails = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchStats() {
      getSheerIDProgramStats(this.uuid)
        .then((response) => {
          this.stats = response.stats;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchMTUserTags() {
      MTUserTags()
        .then((response) => {
          this.mt_user_tags = response.user_tags;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchTemplates(model, templateFilter) {
      getSheerIDTemplates(templateFilter)
        .then((response) => {
          this[`${model}_templates`] = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchProgram() {
      getSheerIDProgram(this.uuid)
        .then((response) => {
          this.program = response.program;
          this.fetchTemplates(
            'success',
            this.program.settings.success.email.filter
          );
          this.fetchTemplates(
            'failure',
            this.program.settings.failure.email.filter
          );
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveSettings() {
      const payload = {
        settings: this.program.settings,
      };

      this.loadingSettings = true;

      updateSheerIDProgram(this.program.id, payload)
        .then((response) => {
          this.loadingSettings = false;
          this.program = response.program;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loadingSettings = false;
          this.$message({ type: 'error', message: err });
        });
    },
    changeProgramStatus() {
      this.loadingProgram = true;
      const payload = {
        enabled: !this.program.enabled,
      };
      updateSheerIDProgram(this.program.id, payload)
        .then((response) => {
          this.program = response.program;
          this.$message({ type: 'success', message: response });
          this.loadingProgram = false;
        })
        .catch((err) => {
          this.loadingProgram = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-main {
  margin-top: 3rem;
  width: 63.25rem;
  margin-left: auto;
  margin-right: auto;
}

.program-name {
  margin-top: 1.875rem;
  font-size: 1.625rem;
  letter-spacing: 0.15px;
  color: #00152a;
  display: flex;
  justify-content: space-between;
}

.top-banner {
  margin-top: 1rem;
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

.analytics {
  margin-top: 4rem;
}

.analytics .name,
.settings .name {
  margin-bottom: 1.25rem;
  margin-top: 2rem;
  font-size: 1.25rem;
  letter-spacing: 0.15px;
  color: #161e27;
}

.analytics .cards .bb-card {
  font-size: 0.875rem;
  font-weight: 700;
  color: #161e27;
}

.analytics .cards .bb-card:hover,
.analytics .cards .bb-card.active {
  cursor: pointer;
  border-color: var(--xpl-color-secondary-lm);
}

.analytics .cards .card-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analytics .cards .card-inner .number {
  font-size: 1.25rem;
}

.settings .bb-row {
  margin-bottom: 2rem;
}

.settings .bb-row:first-child {
  margin-bottom: 1rem;
}

.option {
  font-weight: 700;
  line-height: 1.5;
  color: #00152a;
  margin-bottom: 1.875rem;
}

.inner-option {
  margin-left: 2.675rem;
  margin-top: 2.25rem;
}
</style>
