<template>
  <div v-if="targeted_sms" v-loading="loading">
    <div class="bb-container main-container">
      <header class="bb-header">
        <input
          type="text"
          autocomplete="off"
          v-model.trim="targeted_sms.name"
          @keyup.enter="editName"
        />
        <div class="actions">
          <ApolloPopover position="bottom-middle" display="arrow">
            <template #trigger>
              <span>
                <ApolloButton variant="secondary">
                  Options <ApolloIcon icon="chevron-down" />
                </ApolloButton>
              </span>
            </template>
            <div class="bb-button-dropdown-content">
              <ApolloDropdownOption :onClick="() => handleCommand('delete')">
                <span class="text-danger">Delete</span>
              </ApolloDropdownOption>
            </div>
          </ApolloPopover>
        </div>
      </header>
      <div class="bb-container">
        <main class="bb-main">
          <CustomAlert
            style="margin-bottom: 2rem"
            :title="'Previously sent'"
            type="warning"
            :closable="false"
            show-icon
            v-if="targeted_sms.sent"
          >
            This Targeted SMS has already been sent. Please create a new one if
            you wish to send again.
          </CustomAlert>
          <div class="display-small">Audience Settings</div>
          <BbCard class="bb-card">
            <div class="display-caption" style="margin-bottom: 1rem">
              Who do you want to send to
            </div>
            <div class="options">
              <BBForm>
                <BBFormItem>
                  <label
                    >Any customer who has a visit within the following
                    dates:</label
                  >
                  <div class="bb-row">
                    <div class="bb-col" style="width: 33.33%">
                      <label>Start Date</label>
                      <ApolloInputDate
                        v-model="start_date"
                        placeholder="Start Date"
                      />
                    </div>
                    <div
                      class="bb-col"
                      style="width: 33.33%; padding-left: 1rem"
                    >
                      <label>Start Time</label>
                      <ApolloInputTime
                        v-model="start_time"
                        :min="'05:00'"
                        :max="'23:00'"
                        :step="5"
                        placeholder="Select time"
                      />
                    </div>
                  </div>
                  <div class="bb-row">
                    <div class="bb-col" style="width: 33.33%">
                      <label>End Date</label>
                      <ApolloInputDate
                        v-model="end_date"
                        placeholder="End Date"
                      />
                    </div>
                    <div
                      class="bb-col"
                      style="width: 33.33%; padding-left: 1rem"
                    >
                      <label>End Time</label>
                      <ApolloInputTime
                        v-model="end_time"
                        :min="'05:00'"
                        :max="'23:00'"
                        :step="5"
                        placeholder="Select time"
                      />
                    </div>
                  </div>
                </BBFormItem>
                <BBFormItem>
                  <ApolloButton
                    variant="primary"
                    @click.stop="saveTimes"
                    :loading="saveLoading"
                    v-if="!targeted_sms.sent"
                    >Save</ApolloButton
                  >
                </BBFormItem>
              </BBForm>
            </div>
          </BbCard>

          <div class="display-small">SMS Settings</div>
          <BbCard class="bb-card">
            <div class="display-caption" style="margin-bottom: 1rem">
              SMS Content
            </div>
            <div class="options">
              <BBForm>
                <div class="bb-row">
                  <div class="bb-col" style="width: 50%">
                    <BBFormItem>
                      <label>Body of your SMS</label>
                      <ApolloInput
                        multiline
                        v-model="targeted_sms.body"
                        placeholder="SMS Content"
                      />
                    </BBFormItem>
                  </div>
                  <div class="bb-col" style="width: 45.83%; margin-left: 4.17%">
                    <BBFormItem>
                      <label>Copy a pre-written message</label>
                      <div class="links">
                        Aqua-Tots Incident
                        <a href="#" @click.prevent="copyText('incident')"
                          >Copy</a
                        >
                      </div>
                      <div class="links">
                        Snow Day Closure
                        <a href="#" @click.prevent="copyText('snow')">Copy</a>
                      </div>
                    </BBFormItem>
                  </div>
                </div>
                <BBFormItem>
                  <ApolloButton
                    variant="primary"
                    @click.stop="saveBody"
                    :loading="saveLoading"
                    v-if="!targeted_sms.sent"
                    >Save</ApolloButton
                  >
                </BBFormItem>
              </BBForm>
            </div>
          </BbCard>

          <div class="display-small" v-if="!targeted_sms.sent">
            Review and Send
          </div>
          <div class="display-small" v-if="targeted_sms.sent">Sent</div>
          <BbCard class="bb-card">
            <div class="display-caption" style="margin-bottom: 1rem">
              Estimated Audience
            </div>
            <BbCard :shadow="'none'" class="estimated bb-card">
              <div class="number" v-if="!targeted_sms.count">&mdash;</div>
              <div class="number" v-if="targeted_sms.count">
                {{ $filters.prettyNumber(targeted_sms.count) }}
              </div>
              <div class="caption">Contacts</div>
            </BbCard>
            <ApolloButton
              variant="primary"
              v-if="!targeted_sms.sent"
              :loading="saveLoading"
              :disabled="!targeted_sms.body || !targeted_sms.count"
              @click.stop="sendSMS"
              >Send SMS</ApolloButton
            >
          </BbCard>

          <div class="display-small" v-if="targeted_sms.sent">Opt Outs</div>
          <BbCard class="bb-card" v-if="targeted_sms.sent">
            <BrandbotTable :data="targeted_sms.optouts">
              <BrandbotTableColumn label="Contact">
                <template #default="scope">
                  <router-link
                    target="_blank"
                    :to="'/contacts/' + scope.row.uuid"
                    >{{ scope.row.first_name }}
                    {{ scope.row.last_name }}</router-link
                  >
                </template>
              </BrandbotTableColumn>
              <BrandbotTableColumn prop="phone" label="Phone" />
            </BrandbotTable>
          </BbCard>
        </main>
      </div>
    </div>
  </div>
</template>
<script>
import {
  getTargetedSMSSingle,
  editTargetedSingle,
  deleteTargetedSingle,
  pushTargetedSMS,
} from '@/api';

export default {
  props: ['uuid'],
  data() {
    return {
      loading: false,
      saveLoading: false,
      targeted_sms: null,
      start_date: null,
      end_date: null,
      start_time: null,
      end_time: null,
      timeSteps: {
        start: '05:00',
        step: '00:05',
        end: '23:00',
      },
    };
  },
  created() {
    this.fetchTargeted();
  },
  methods: {
    saveBody() {
      const payload = {
        body: this.targeted_sms.body,
      };

      this.saveLoading = true;

      editTargetedSingle(this.targeted_sms.id, payload)
        .then((response) => {
          this.saveLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.saveLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    saveTimes() {
      const payload = {
        start_date: this.start_date,
        start_time: this.start_time,
        end_date: this.end_date,
        end_time: this.end_time,
      };

      this.saveLoading = true;

      editTargetedSingle(this.targeted_sms.id, payload)
        .then((response) => {
          this.saveLoading = false;
          this.$message({ type: 'success', message: response });
          this.fetchTargeted();
        })
        .catch((err) => {
          this.saveLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    editName() {
      const payload = {
        name: this.targeted_sms.name,
      };

      editTargetedSingle(this.targeted_sms.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchTargeted() {
      this.loading = true;
      getTargetedSMSSingle(this.uuid)
        .then((response) => {
          this.targeted_sms = response.targeted_sms;
          this.start_date = response.targeted_sms.settings.start_date;
          this.start_time = response.targeted_sms.settings.start_time;
          this.end_date = response.targeted_sms.settings.end_date;
          this.end_time = response.targeted_sms.settings.end_time;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    handleCommand(command) {
      if (command === 'delete') {
        this.$confirm('Are you sure you want to delete this?').then(() => {
          this.deleteTargeted();
        });
      }
    },
    deleteTargeted() {
      this.loading = true;
      deleteTargetedSingle(this.targeted_sms.id)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.$router.push('/apps/targeted-sms');
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    copyText(type) {
      if (type === 'incident') {
        this.$copyText('Aqua-Tots Incident').then(() => {
          this.$message({ type: 'success', message: 'Copied!' });
        });
      }

      if (type === 'snow') {
        this.$copyText('Snow Day closed!').then(() => {
          this.$message({ type: 'success', message: 'Copied!' });
        });
      }
    },
    sendSMS() {
      this.$confirm('Are you sure you want to send this SMS?').then(() => {
        this.sendTargetedSMS();
      });
    },
    sendTargetedSMS() {
      const payload = {
        id: this.targeted_sms.id,
      };
      this.saveLoading = true;
      pushTargetedSMS(payload)
        .then((response) => {
          this.saveLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.saveLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.main-container {
  background-color: white;
}

.bb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #d9e7f0;
}

.bb-header input {
  text-align: left;
  border: none;
  outline: none;
  width: calc(100% / 3);
  font-size: 1.25rem;
  line-height: 1.4;
  color: #00152a;
}

.bb-header .actions {
  width: calc(100% / 3);
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.bb-header .actions .btn:first-child {
  margin-right: 1rem;
}

.bb-main {
  height: 100%;
  max-width: 60%;
  padding-bottom: 5rem;
  margin-left: auto;
  margin-right: auto;
}

.bb-card {
  margin-bottom: 2rem;
}

.bb-card.estimated {
  width: 30%;
  text-align: center;
}

.bb-card.estimated .number {
  font-size: 2rem;
  font-weight: bold;
}

.bb-card.estimated .caption {
  font-size: 0.875rem;
  color: #617080;
}

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
}

.links {
  line-height: 1.5;
  display: flex;
  justify-content: space-between;
}

.links a {
  font-size: 0.875rem;
  color: #00152a;
  text-decoration: underline;
}

.display-small {
  margin-bottom: 1rem;
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}
</style>
