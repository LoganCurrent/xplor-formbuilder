<template>
  <div :class="{ 'marketing-calendar-body': shellless }">
    <div v-if="!shellless" class="nav-subheader">
      <div class="nav-inner">
        <div v-if="!$isGrowthHubActive">Your Calendar</div>
        <div class="nav-pills">
          <div v-if="$isGrowthHubActive" class="pill active">Calendar</div>
          <div class="pill" @click="$router.push('/calendar/list?type=emails')">
            Emails
          </div>
          <div v-if="!$isGrowthHubActive">
            <div class="pill" @click="$router.push('/sales/tasks')">To-Do</div>
          </div>
        </div>
      </div>
      <DropdownButton
        label="Create New"
        :onClick="onDropdownClick"
        variant="primary"
        size="md"
        :dropdownValues="dropdownValues"
      />
    </div>
    <div class="calendar-container">
      <div class="calendar-picker">
        <input type="text" id="datepicker-value" hidden />
        <div id="datepicker"></div>
      </div>
      <div class="calendar-inner">
        <div
          class="calendar-item"
          v-for="calendar_item in calendar"
          :key="calendar_item.date"
        >
          <div class="day">{{ calendar_item.date }}</div>
          <div class="card empty" v-if="!calendar_item.items.length">
            Nothing scheduled for today
          </div>
          <template v-if="calendar_item.items.length">
            <div
              class="card hoverable"
              v-for="item in calendar_item.items"
              :key="item.id"
              @click.stop="showCalendarItem(item)"
            >
              <div
                :class="[
                  'card-body',
                  item.type === 'scheduled_email' ? 'email' : 'task',
                ]"
              >
                <div class="status" v-if="item.type === 'scheduled_email'">
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/in-progress.svg"
                    v-if="!item.scheduled && !item.overdue"
                  />
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/complete.svg"
                    v-if="item.scheduled && item.sent"
                  />
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/scheduled.svg"
                    v-if="item.scheduled && !item.sent"
                  />
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/alert.svg"
                    v-if="
                      item.incomplete &&
                      !item.scheduled &&
                      !item.sent &&
                      item.overdue
                    "
                  />
                </div>
                <div class="status" v-if="item.type === 'scheduled_task'">
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/empty.svg"
                    v-if="!item.complete && !item.overdue"
                  />
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/complete.svg"
                    v-if="item.complete"
                  />
                  <img
                    src="https://assets.brandbot.com/public/icons/scheduled-items/alert.svg"
                    v-if="!item.complete && item.overdue"
                  />
                </div>
                <div class="details-container">
                  <div class="name">
                    <ApolloIcon
                      icon="envelope"
                      v-if="item.type === 'scheduled_email'"
                    />
                    <ApolloIcon
                      icon="clipboard"
                      v-if="
                        item.type === 'scheduled_task' && item.phone_call === 0
                      "
                    />
                    <ApolloIcon
                      icon="phone"
                      v-if="
                        item.type === 'scheduled_task' && item.phone_call === 1
                      "
                    />
                    <h6>{{ item.name }}</h6>
                  </div>
                  <div class="details" v-if="item.type === 'scheduled_email'">
                    <span class="text-muted" v-if="item.sent"
                      >Sent on
                      {{ $filters.humanDateTime(item.scheduled_at) }}</span
                    >
                    <span class="text-muted" v-if="item.scheduled && !item.sent"
                      >Scheduled for
                      {{ $filters.humanDateTime(item.scheduled_at) }}</span
                    >
                    <span
                      class="text-muted"
                      v-if="!item.scheduled && item.email_id && !item.overdue"
                      >In Progress &middot;
                      {{ $filters.humanDateTime(item.scheduled_at) }}</span
                    >
                    <span
                      class="text-muted"
                      v-if="!item.scheduled && item.email_id && item.overdue"
                      >Overdue &middot;
                      {{ $filters.humanDateTime(item.scheduled_at) }}</span
                    >
                    <span class="text-muted" v-if="!item.email_id"
                      >Not Started &middot;
                      {{ $filters.humanDateTime(item.scheduled_at) }}</span
                    >
                  </div>
                </div>
                <ScheduledEmailMetrics
                  v-if="
                    item.type === 'scheduled_email' &&
                    item.scheduled &&
                    item.sent &&
                    item.email_uuid
                  "
                  :typeUuid="item.uuid"
                />
                <div class="associated" v-if="item.type === 'scheduled_task'">
                  <span v-if="item.associated_contact_first_name"
                    >{{ item.associated_contact_first_name }}
                    {{ item.associated_contact_last_name }}</span
                  >
                  <span v-if="!item.associated_contact_first_name">{{
                    item.associated_contact_email
                  }}</span>
                </div>
                <div class="assignee" v-if="item.assigned_type === 'user'">
                  <BBAvatar
                    :username="
                      item.assigned_user_first_name
                        ? ' ' +
                          item.assigned_user_first_name +
                          ' ' +
                          item.assigned_user_last_name
                        : item.assigned_user_email
                    "
                    v-if="item.assigned_user_id"
                  />
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
    <ScheduledEmail v-if="scheduled.email" :corporate="corporate" />
    <TasksSidebar
      v-if="show_tasks_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
    <PhoneCallsSidebar
      v-if="show_phone_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import BBAvatar from '@/components/BBAvatar.vue';
import DropdownButton from '@/components/lib/DropdownButton.vue';
import EventBus from '@/event-bus';
import store from '@/store';
import {
  createTaskPhoneShellHandlers,
  marketingCalendarShelllessMixin,
} from '@/utils/marketingCalendarEvents';
import flatpickr from 'flatpickr';
import moment from 'moment';
import PhoneCallsSidebar from '../Tasks/PhoneCallsSidebar.vue';
import TasksSidebar from '../Tasks/TasksSidebar.vue';
import ScheduledEmail from './ScheduledEmail.vue';
import ScheduledEmailMetrics from './ScheduledEmailMetrics.vue';

export default {
  mixins: [marketingCalendarShelllessMixin],
  components: {
    BBAvatar,
    ScheduledEmail,
    ScheduledEmailMetrics,
    TasksSidebar,
    PhoneCallsSidebar,
    DropdownButton,
  },
  props: {
    shellless: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      show_tasks_sidebar: false,
      show_phone_sidebar: false,
      scheduledTaskId: null,
      corporate: false,
      scheduled: {
        email: false,
      },
      calendar: [],
      tabs: {
        calendar: true,
        list: false,
      },
      dates: {
        start: null,
        end: null,
      },
    };
  },
  beforeRouteEnter(to, from, next) {
    if (Object.keys(store.state.user).length === 0) {
      store.dispatch('refreshUser').then(() => {
        next();
      });
    } else {
      next();
    }
  },
  mounted() {
    // eslint-disable-next-line
    document.title = `Calendar | ${this.$store.getters.brandName}`;

    EventBus.$on('scheduled_modal.close', () => {
      this.scheduled.email = false;
    });

    EventBus.$on('calendar.refresh', () => {
      this.fetchCalendarItems();
    });

    EventBus.$on('calendar.task_sidebar.close', (refresh) => {
      this.show_tasks_sidebar = false;
      this.show_phone_sidebar = false;
      if (refresh) {
        this.fetchCalendarItems();
      }
    });
  },
  created() {
    this.dates.start = moment().format('YYYY-MM-DD');
    this.dates.end = moment().format('YYYY-MM-DD');
    this.fetchCalendarItems();

    if (this.$route.path.indexOf('/tasks') > -1) {
      this.show_tasks_sidebar = true;
      this.scheduledTaskId = this.$route.params.id;
    }

    if (this.$route.path.indexOf('/call-reminders') > -1) {
      this.show_phone_sidebar = true;
      this.scheduledTaskId = this.$route.params.id;
    }

    this.$nextTick(() => {
      flatpickr('#datepicker-value', {
        mode: 'range',
        inline: true,
        dateFormat: 'Y-m-d',
        defaultDate: [this.dates.start, this.dates.end],
        minDate: '2017-01-01',
        onChange: (selectedDates) => {
          if (selectedDates.length > 0) {
            this.dates = {
              ...this.dates,
              start: moment(selectedDates[0]).format('YYYY-MM-DD'),
            };
          }

          if (selectedDates.length === 2) {
            this.dates = {
              ...this.dates,
              end: moment(selectedDates[1]).format('YYYY-MM-DD'),
            };
            this.fetchCalendarItems();
          }
        },
      });
    });
  },
  beforeUnmount() {
    document.title = this.$store.getters.brandName;
    EventBus.$off('scheduled_modal.close');
    EventBus.$off('calendar.refresh');
    EventBus.$off('calendar.task_sidebar.close');
  },
  computed: {
    dropdownValues() {
      const values = [
        {
          name: 'Scheduled Email',
          icon: 'envelope',
          value: 'scheduled_email',
        },
        {
          name: 'Task',
          icon: 'clipboard',
          value: 'scheduled_task',
        },
        {
          name: 'Phone Call Reminder',
          icon: 'phone',
          value: 'scheduled_phone_call',
        },
      ];

      if (
        this.$store.getters.contextAccount &&
        this.$store.getters.contextAccount.franchise
      ) {
        values.push({
          name: 'Pushed Corporate Email',
          icon: 'open-rect-arrow-in',
          value: 'scheduled_corporate_email',
        });
      }

      return values;
    },
  },
  methods: {
    getMarketingCalendarShellHandlers() {
      return createTaskPhoneShellHandlers(this, ({ corporate }) => {
        this.corporate = corporate;
        this.scheduled.email = true;
      });
    },
    onDropdownClick(item) {
      switch (item.value) {
        case 'scheduled_email':
          this.scheduled.email = true;
          break;
        case 'scheduled_task':
          this.show_tasks_sidebar = true;
          this.scheduledTaskId = null;
          break;
        case 'scheduled_phone_call':
          this.show_phone_sidebar = true;
          this.scheduledTaskId = null;
          break;
        case 'scheduled_corporate_email':
          this.scheduled.email = true;
          this.corporate = true;
          this.scheduledTaskId = null;
          break;
        default:
          break;
      }
    },
    showCalendarItem(item) {
      if (item.type === 'scheduled_email') {
        this.$router.push(`/scheduled-emails/${item.uuid}`);
      }

      if (item.type === 'scheduled_task') {
        if (item.phone_call) {
          this.show_phone_sidebar = true;
        } else {
          this.show_tasks_sidebar = true;
        }
        this.scheduledTaskId = item.id;
      }
    },
    fetchCalendarItems(startDate = null, endDate = null) {
      api
        .getCalendarItems(
          this.dates.start || startDate,
          this.dates.end || endDate
        )
        .then((response) => {
          this.calendar = response.calendar;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>

<style lang="scss">
@import '@/assets/styles/calendar.scss';
</style>

<style lang="scss" scoped>
.nav-subheader {
  justify-content: space-between;
  position: fixed;
  z-index: 10;
}

.nav-inner {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}
</style>
