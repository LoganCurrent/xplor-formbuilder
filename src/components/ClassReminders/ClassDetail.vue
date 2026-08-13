<template>
  <main class="bb-main">
    <router-link to="/apps/class-reminders" class="go-back"
      ><ApolloIcon icon="chevron-left" /> Go Back</router-link
    >
    <div class="bb-row class-name">
      <div class="bb-col" style="width: 100%" v-if="class_detail">
        {{ class_detail.class_name }}
      </div>
      <ApolloPopover position="top-left" display="arrow">
        <template #trigger>
          <span>
            <ApolloButton variant="secondary">
              Options <ApolloIcon icon="chevron-down" />
            </ApolloButton>
          </span>
        </template>
        <div class="bb-button-dropdown-content">
          <ApolloDropdownOption
            v-for="option in options"
            :key="option.command"
            :onClick="() => handleCommand(option.command)"
          >
            {{ option.label }}
          </ApolloDropdownOption>
        </div>
      </ApolloPopover>
    </div>

    <div class="bb-row top-banner" v-if="class_detail">
      <div class="bb-col" style="width: 100%">
        <BbCard :class="[class_detail.active ? '' : 'inactive']">
          <div class="inner">
            <span v-if="class_detail.active"
              >This class will receive automated reminders</span
            >
            <span v-if="!class_detail.active"
              >This class IS NOT set to receive automated reminders</span
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeStatusClass"
              :loading="loadingClassDetail"
              v-if="class_detail.active"
              >Turn Off for This Class</ApolloButton
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeStatusClass"
              :loading="loadingClassDetail"
              v-if="!class_detail.active"
              >Turn On for This Class</ApolloButton
            >
          </div>
        </BbCard>
      </div>
    </div>

    <div class="bb-row class-description" v-if="class_detail">
      <div class="bb-col" style="width: 100%">
        <BbCard>
          <div class="instructor">
            <ApolloIcon icon="circle-user" />
            {{ class_detail.instructor_first_name }}
            {{ class_detail.instructor_last_name }}
          </div>
          <div class="start-time">
            <ApolloIcon icon="clock" />
            {{ $filters.humanTime(class_detail.start_time) }}
          </div>
          <div class="location" v-if="class_detail.location_name">
            <ApolloIcon icon="pin-1" />
            {{ class_detail.location_name }}
          </div>
        </BbCard>
      </div>
    </div>

    <div class="bb-row class-links" v-if="class_detail">
      <div class="bb-col" style="width: 100%">
        <BbCard>
          <BBForm>
            <BBFormItem>
              <label>Virtual Link Here</label>
              <ApolloInput
                v-model="class_detail.virtual_link"
                placeholder="Virtual Link Here"
              />
            </BBFormItem>
            <BBFormItem>
              <label>Playlist Link Here (Optional)</label>
              <ApolloInput
                v-model="class_detail.playlist_link"
                placeholder="Playlist Link Here (Optional)"
              />
            </BBFormItem>
            <BBFormItem>
              <ApolloButton
                variant="primary"
                :loading="loadingLinks"
                @click="updateLinks"
                >Save Changes</ApolloButton
              >
            </BBFormItem>
          </BBForm>
        </BbCard>
      </div>
    </div>

    <div class="bb-row class-roster">
      <div class="bb-col" style="width: 100%">
        <BbCard>
          <div class="bb-row">
            <div class="bb-col" style="width: 50%">
              All Time Visits Shoutouts
            </div>
            <div style="width: 50%" class="roster-heading bb-col">
              <span class="pull-right bb-inline-block">
                <ApolloButton
                  variant="secondary"
                  size="sm"
                  @click="fetchRoster"
                  :loading="loadingRoster"
                  >Show Shoutouts</ApolloButton
                ></span
              >
            </div>
          </div>
          <BrandbotTable :data="roster">
            <BrandbotTableColumn prop="name" label="Name" />
            <BrandbotTableColumn
              prop="all_visits"
              label="All Time Visits"
              align="right"
            />
          </BrandbotTable>
        </BbCard>
      </div>
    </div>
  </main>
</template>
<script>
import {
  getClassDetail,
  getClassRoster,
  updateClassDetail,
  classRemindersSendTestSMS,
  classRemindersSendTestEmail,
} from '@/api';

export default {
  props: ['uuid'],
  data() {
    return {
      class_detail: null,
      roster: [],
      loadingClassDetail: false,
      loadingRoster: false,
      loadingLinks: false,
    };
  },
  created() {
    this.fetchClassDetail();
  },
  computed: {
    options() {
      const options = [];
      const notZingfit =
        this.$store.getters.contextAccount.active_vendors.indexOf('zingfit') ===
        -1;
      const notPike13 =
        this.$store.getters.contextAccount.active_vendors.indexOf('pike13') ===
        -1;

      if (notZingfit) {
        options.push({
          label: 'Send a Test Email for Registration',
          command: 'email-registration',
        });
      }

      options.push({
        label: 'Send a Test Email for the Hour Reminder',
        command: 'email-hour',
      });
      options.push({
        label: 'Send a Test Email for the 15 minutes Reminder',
        command: 'email-fifteen_minutes',
      });
      options.push({
        label: 'Send a Test Email for the 5 minutes Reminder',
        command: 'email-five_minutes',
      });

      if (notZingfit && notPike13) {
        options.push({
          label: 'Send a Test SMS for Registration',
          command: 'sms-registration',
        });
        options.push({
          label: 'Send a Test SMS for the Hour Reminder',
          command: 'sms-hour',
        });
        options.push({
          label: 'Send a Test SMS for the 15 minutes Reminder',
          command: 'sms-fifteen_minutes',
        });
        options.push({
          label: 'Send a Test SMS for the 5 minutes Reminder',
          command: 'sms-five_minutes',
        });
      }

      return options;
    },
  },
  methods: {
    handleCommand(command) {
      const payload = {
        type: command.split('-')[1],
        class_id: this.class_detail.class_id,
      };
      if (command.indexOf('email') > -1) {
        // This is an email test
        this.$prompt('Please input your e-mail', {
          confirmButtonText: 'Send',
          cancelButtonText: 'Cancel',
          inputPattern:
            /[\w!#$%&'*+/=?^_`{|}~-]+(?:\.[\w!#$%&'*+/=?^_`{|}~-]+)*@(?:[\w](?:[\w-]*[\w])?\.)+[\w](?:[\w-]*[\w])?/,
          inputErrorMessage: 'Invalid Email',
        }).then(({ value }) => {
          payload.email = value;
          this.sendTestEmail(payload);
        });
      }

      if (command.indexOf('sms') > -1) {
        // This is an sms test
        this.$prompt('Please input your mobile number', {
          confirmButtonText: 'Send',
          cancelButtonText: 'Cancel',
        }).then(({ value }) => {
          payload.phone = value;
          this.sendTestSMS(payload);
        });
      }
    },
    sendTestSMS(payload) {
      classRemindersSendTestSMS(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    sendTestEmail(payload) {
      classRemindersSendTestEmail(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchClassDetail() {
      getClassDetail(this.uuid)
        .then((response) => {
          this.class_detail = response.class_detail;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    changeStatusClass() {
      this.loadingClassDetail = true;
      const payload = {
        active: !this.class_detail.active,
      };
      updateClassDetail(this.uuid, payload)
        .then((response) => {
          this.loadingClassDetail = false;
          this.$message({ type: 'success', message: response });
          this.fetchClassDetail();
        })
        .catch((err) => {
          this.loadingClassDetail = false;
          this.$message({ type: 'error', message: err });
        });
    },
    updateLinks() {
      this.loadingLinks = true;
      const payload = {
        virtual_link: this.class_detail.virtual_link,
        playlist_link: this.class_detail.playlist_link,
      };
      updateClassDetail(this.uuid, payload)
        .then((response) => {
          this.loadingLinks = false;
          this.$message({ type: 'success', message: response });
          this.fetchClassDetail();
        })
        .catch((err) => {
          this.loadingLinks = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchRoster() {
      this.loadingRoster = true;

      const payload = {
        uuid: this.uuid,
      };

      getClassRoster(payload)
        .then((response) => {
          this.loadingRoster = false;
          this.roster = response.roster;
        })
        .catch((err) => {
          this.loadingRoster = false;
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

.class-name {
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

.class-description {
  margin-bottom: 1.5rem;
}

.class-links {
  margin-bottom: 1.875rem;
}

.instructor {
  font-size: 0.875rem;
  font-weight: 700;
  color: #17202c;
  display: flex;
  align-items: center;
}

.start-time {
  font-size: 0.875rem;
  font-weight: 700;
  color: #17202c;
  display: flex;
  align-items: center;
}

.location {
  font-size: 0.875rem;
  font-weight: 700;
  color: #17202c;
  display: flex;
  align-items: center;
}

.roster-heading {
  font-size: 1rem;
  font-weight: 700;
  color: #00152a;
}
</style>
