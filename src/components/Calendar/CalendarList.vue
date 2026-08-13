<template>
  <div :class="{ 'marketing-calendar-body': shellless }">
    <div v-if="!shellless" class="nav-subheader">
      <div class="nav-inner">
        <div v-if="!$isGrowthHubActive">Your Calendar</div>
        <div class="nav-pills">
          <div
            v-if="$isGrowthHubActive"
            class="pill"
            @click="$router.push('/calendar')"
          >
            Calendar
          </div>
          <div
            :class="['pill', filters.emails ? 'active' : '']"
            @click="toggleFilter('emails')"
          >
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
        <div class="filters">
          <div class="filters-inner">
            <h6 style="display: flex">Filter by Assignee</h6>
            <div class="assignee">
              <ApolloSelect
                v-model="selectedAssignee"
                filterable
                clearable
                value-key="uuid"
                placeholder="Select"
                :loading="membersLoading"
                :choices="membersChoices"
                style="min-width: 190px"
              />

              <div class="text-muted small"></div>
            </div>

            <h6>Filter by Status</h6>
            <div class="statuses" v-if="filters.emails">
              <ApolloCheckbox
                v-model="filter_statuses.not_started"
                @update:modelValue="filterStatuses"
              >
                Not Started
              </ApolloCheckbox>
              <ApolloCheckbox
                v-model="filter_statuses.draft"
                @update:modelValue="filterStatuses"
              >
                In Progress
              </ApolloCheckbox>
              <ApolloCheckbox
                v-model="filter_statuses.scheduled"
                @update:modelValue="filterStatuses"
              >
                Scheduled
              </ApolloCheckbox>
              <ApolloCheckbox
                v-model="filter_statuses.sent"
                @update:modelValue="filterStatuses"
              >
                Sent
              </ApolloCheckbox>
              <ApolloCheckbox
                v-model="filter_statuses.overdue"
                @update:modelValue="filterStatuses"
              >
                Overdue
              </ApolloCheckbox>
            </div>
          </div>
        </div>
      </div>
      <div class="calendar-inner">
        <div class="filters">
          <div class="search-bar">
            <ApolloIcon icon="magnifier" />
            <input
              type="search"
              name="query"
              v-model="query"
              class="form-control"
              placeholder="Start typing to search..."
              autocomplete="off"
            />
            <button
              type="button"
              class="xpl-button xpl-button--secondary right-radius-only"
              @click.stop="toggleOrder"
            >
              {{ oldest_first ? 'Most recent' : 'Oldest' }} first
            </button>
          </div>
        </div>

        <div class="calendar-item" v-for="item in filteredItems" :key="item.id">
          <div class="card hoverable" @click.stop="showCalendarItem(item)">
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
                    >Sent &middot;
                    {{ $filters.humanDateTime(item.scheduled_at) }}</span
                  >
                  <span class="text-muted" v-if="item.scheduled && !item.sent"
                    >Scheduled &middot;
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
              <div class="due-date" v-if="item.type === 'scheduled_task'">
                {{ $filters.humanDate(item.scheduled_at_day, false) }}
              </div>
              <div class="assignee">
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
        </div>

        <div class="text-center load-more" v-if="filteredItems.length">
          <a
            href="#"
            class="xpl-button xpl-button--secondary"
            @click.prevent="loadMore"
            >Load more</a
          >
        </div>
      </div>
    </div>
    <ScheduledEmail v-if="show_scheduled_email" :corporate="corporate" />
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
import {
  createTaskPhoneShellHandlers,
  marketingCalendarShelllessMixin,
} from '@/utils/marketingCalendarEvents';
import _ from 'lodash';
import PhoneCallsSidebar from '../Tasks/PhoneCallsSidebar.vue';
import TasksSidebar from '../Tasks/TasksSidebar.vue';
import ScheduledEmail from './ScheduledEmail.vue';
import ScheduledEmailMetrics from './ScheduledEmailMetrics.vue';

const NULL_VALUE = 'Any';

export default {
  mixins: [marketingCalendarShelllessMixin],
  components: {
    BBAvatar,
    TasksSidebar,
    PhoneCallsSidebar,
    ScheduledEmail,
    ScheduledEmailMetrics,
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
      assignee: null,
      corporate: false,
      show_tasks_sidebar: false,
      show_phone_sidebar: false,
      scheduledTaskId: null,
      create_dropdown: false,
      show_scheduled_email: false,
      show_filters: false,
      filters: {
        calendar: !this.$route.query?.type,
        emails: this.$route.query?.type === 'emails',
      },
      query: '',
      campaign_query: '',
      assignee_query: '',
      items: [],
      offset: 0,
      members: [],
      filter_assigned: null,
      selectedAssignee: null,
      filter_statuses: {
        not_started: false,
        draft: false,
        scheduled: false,
        sent: false,
        overdue: false,
      },
      campaigns: [],
      filter_campaign: null,
      campaign_dropdown: false,
      oldest_first: true,
      membersLoading: false,
    };
  },
  mounted() {
    // eslint-disable-next-line
    document.title = `Calendar List View | ${this.$store.getters.brandName}`;

    EventBus.$on('calendar.task_sidebar.close', (refresh) => {
      this.show_tasks_sidebar = false;
      this.show_phone_sidebar = false;
      if (refresh) {
        this.fetchItemsFiltered(this.filters.emails ? 'emails' : 'tasks', true);
      }
    });

    EventBus.$on('scheduled_modal.close', () => {
      this.show_scheduled_email = false;
    });
  },
  created() {
    const type = this.$route.query?.type || 'emails';
    this.filters[type] = true;
    this.fetchItemsFiltered(type);
    this.fetchTeamMembers();
    this.fetchCampaigns();
  },
  computed: {
    membersChoices() {
      const choices = this.members.map((member) => ({
        groupName: member.name,
        options: member.group.map((option) => ({
          label: option.email,
          value: option,
        })),
      }));

      if (choices.length) {
        choices[0].options = [
          {
            label: NULL_VALUE,
            value: null,
          },
          ...choices[0].options,
        ];
      }

      return choices;
    },
    filteredCampaigns() {
      if (this.campaign_query.length) {
        const query = this.campaign_query.toLowerCase();
        return this.campaigns.filter(
          (c) => c.name.toLowerCase().indexOf(query) > -1
        );
      }

      return this.campaigns;
    },
    filteredAssignee() {
      if (this.assignee_query.length) {
        const query = this.assignee_query.toLowerCase();
        return _.pickBy(this.members, (val) => {
          const fullname = `${val.first_name} ${val.last_name}`.toLowerCase();
          return fullname.indexOf(query) > -1;
        });
      }

      return this.members;
    },
    filteredItems() {
      if (this.query.length) {
        const query = this.query.toLowerCase();
        return this.items.filter((i) => {
          const contactFName = i.associated_contact_first_name
            ? i.associated_contact_first_name
            : '';
          const contactLName = i.associated_contact_last_name
            ? i.associated_contact_last_name
            : '';
          const contactEmail = i.associated_contact_email
            ? i.associated_contact_email
            : '';
          return (
            i.name.toLowerCase().indexOf(query) > -1 ||
            contactFName.toLowerCase().indexOf(query) > -1 ||
            contactLName.toLowerCase().indexOf(query) > -1 ||
            contactEmail.toLowerCase().indexOf(query) > -1
          );
        });
      }

      return this.items;
    },
    dropdownValues() {
      const values = [
        { name: 'Scheduled Email', icon: 'envelope', value: 'scheduled_email' },
        { name: 'Task', icon: 'clipboard', value: 'scheduled_task' },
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
  beforeUnmount() {
    document.title = this.$store.getters.brandName;

    EventBus.$off('calendar.task_sidebar.close');
    EventBus.$off('scheduled_modal.close');
  },
  methods: {
    getMarketingCalendarShellHandlers() {
      return createTaskPhoneShellHandlers(this, ({ corporate }) => {
        this.corporate = corporate;
        this.show_scheduled_email = true;
      });
    },
    onDropdownClick(item) {
      switch (item.value) {
        case 'scheduled_email':
          this.show_scheduled_email = true;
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
          this.show_scheduled_email = true;
          this.corporate = true;
          break;
        default:
          break;
      }
    },
    toggleOrder() {
      this.oldest_first = !this.oldest_first;
      this.fetchItemsFiltered(null, false, this.oldest_first ? 'desc' : 'asc');
    },
    filterStatuses() {
      const activeTab = this.filters.emails ? 'emails' : 'tasks';
      this.fetchItemsFiltered(activeTab);
    },
    filterCampaign(campaign) {
      this.filter_campaign = campaign;
      this.campaign_dropdown = false;

      const activeTab = this.filters.emails ? 'emails' : 'tasks';
      this.fetchItemsFiltered(activeTab);
    },
    fetchTeamMembers() {
      this.membersLoading = true;
      api
        .getTeamMembers()
        .then((response) => {
          this.members = response.multi;
          this.membersLoading = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.membersLoading = false;
        });
    },
    fetchCampaigns() {
      api
        .getCampaignsSmall()
        .then((response) => {
          this.campaigns = response.campaigns;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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
    toggleFilter(filter) {
      this.filters.emails = false;
      this.filters[filter] = true;
      this.filter_assigned = null;
      this.filter_statuses = {
        not_started: false,
        draft: false,
        scheduled: false,
        sent: false,
        overdue: false,
      };
      this.filter_campaign = null;
      this.fetchItemsFiltered(filter);
      this.$router.push({ name: 'calendar list', query: { type: filter } });
    },
    fetchItemsFiltered(filter, closed = false) {
      // Let's see if filtered
      let assignee = this.filter_assigned
        ? JSON.stringify(this.filter_assigned)
        : '';

      const statuses = Object.keys(this.filter_statuses).reduce((acc, curr) => {
        if (this.filter_statuses[curr]) {
          acc.push(curr);
        }
        return acc;
      }, []);

      let campaign = '';
      if (this.filter_campaign) {
        campaign = this.filter_campaign.id;
      }

      if (!filter) {
        filter = this.filters.emails ? 'emails' : 'tasks';
      }

      api
        .getCalendarItems(
          '',
          '',
          filter,
          this.offset,
          assignee,
          statuses,
          campaign,
          this.oldest_first ? 'desc' : 'asc'
        )
        .then((response) => {
          if (this.offset && !closed) {
            this.items = this.items.concat(response.items);
          } else {
            this.items = response.items;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    loadMore() {
      this.offset += 25;
      this.fetchItemsFiltered();
    },
  },
  watch: {
    selectedAssignee: function (selectedOption) {
      if (selectedOption && selectedOption !== NULL_VALUE) {
        this.filter_assigned = selectedOption.group_members_count
          ? {
              type: 'group',
              uuid: selectedOption.uuid,
              name: selectedOption.email,
              email: selectedOption.email,
            }
          : {
              type: 'user',
              id: selectedOption.id,
              first_name: selectedOption.first_name,
              last_name: selectedOption.last_name,
              email: selectedOption.email,
            };
      } else this.filter_assigned = null;

      const activeTab = this.filters.emails ? 'emails' : 'tasks';
      this.fetchItemsFiltered(activeTab);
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

.calendar-container {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 0;
  margin: 0;
  padding-top: 4rem;
}

.calendar-picker {
  height: 100vh;
  background-color: #fff;
  border-right: 1px solid rgb(229, 231, 235);
  width: 17rem;
  min-width: 17rem;
  max-width: 17rem;
  position: fixed;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-bottom: 25rem;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: 3;
}

.calendar-inner {
  width: 100%;
  padding-top: 1.5rem;
  padding-left: 18.5rem;
  padding-right: 1.5rem;
}

.calendar-picker .title {
  margin-bottom: 0.5rem;
  font-size: 0.625rem;
  font-weight: 800;
  line-height: 2;
  color: rgb(97, 112, 128);
  text-transform: uppercase;
}

.types {
  margin-top: 2rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.types a {
  display: block;
  border-radius: 6px;
  font-weight: 700;
  color: #afbcca;
  padding-left: 5px;
  padding-right: 5px;
  padding-top: 6px;
  padding-bottom: 6px;
  transition: all 150ms ease-in-out;
}

.types a:hover,
.types a.active {
  text-decoration: none;
  background-color: var(--xpl-color-gray-400);
  color: #1d364b;
}

.calendar-item .card {
  cursor: pointer;
  margin-bottom: 0.35rem;
}

.calendar-item .card.empty {
  cursor: initial;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  background-color: #edf2f4;
  border: solid 1px var(--xpl-color-gray-400);
  box-shadow: none;
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: #617080;
}

.calendar-item .card .card-body {
  padding: 1rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
}

.calendar-item .card .card-body.task {
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  align-items: center;
}

.calendar-item .card .card-body :deep(xpl-icon) {
  color: rgb(217, 231, 240);
  margin-left: 0.875rem;
}
.calendar-item .card .card-body h6 {
  margin-bottom: 0;
}

.calendar-item .card .card-body :deep(xpl-icon) {
  margin-right: 1rem;
}
.calendar-item .card .card-body .status,
.calendar-item .card .card-body .status img {
  width: 1.5rem;
  height: 1.5rem;
  display: block;
}

.calendar-item .card .card-body .associated {
  flex-shrink: 0;
  flex-grow: 0;
  min-width: 10rem;
  width: 10rem;
  text-align: left;
  margin-left: auto;
  font-size: 0.875rem;
  color: rgb(98, 98, 98);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calendar-item .card .card-body .due-date {
  flex-shrink: 0;
  flex-grow: 0;
  font-size: 0.875rem;
  color: rgb(98, 98, 98);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calendar-item .card .card-body .assignee {
  width: 1.5rem;
  margin-left: auto;
}

.calendar-item .card .card-body .associated + .assignee,
.calendar-item .card .card-body .due-date + .assignee {
  margin-left: 5rem;
}

.calendar-item .card .card-body .details-container {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
  flex-basis: 25rem;
}

.calendar-item .card .card-body .details-container .name {
  display: flex;
}

.calendar-item .card .card-body .details-container .name h6 {
  line-height: 1rem;
}

.calendar-item .card .card-body .details-container .name h6 {
  font-weight: 700;
  color: rgb(76, 79, 82);
}

.calendar-item .card .card-body .details-container .details {
  margin-top: 0.25rem;
  margin-left: 0.875rem;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  color: rgb(132, 143, 153);
  font-size: 0.75rem;
}

.load-more {
  margin-top: 1.5rem;
  margin-bottom: 3rem;
}

.search-bar {
  display: flex;
  margin: 0;
  margin-bottom: 1.5rem;
}

.search-bar input {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
  max-height: 40px;
  background: white;
}

.search-bar .btn {
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
  border-color: #e9f1f6;
  border-left: none;
  background-color: rgba(255, 255, 255, 0.5);
  color: #495057;
}

.right-radius-only {
  border-radius: 0 50px 50px 0;
  white-space: nowrap;
}

.calendar-picker hr {
  margin-left: -1.5rem;
  margin-right: -1.5rem;
  border-top: 1px solid var(--xpl-color-gray-400);
}

.filters {
  margin-top: 1rem;
}

.filters .dropdown-menu {
  max-height: 15rem;
  overflow-y: scroll;
  max-width: 14rem;
}

.filters .drawer {
  margin-top: 1rem;
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.6;
  color: #617080;
  cursor: pointer;
}

.filters .drawer :deep(xpl-icon) {
  color: #617080;
  cursor: pointer;
}

.filters h6 {
  text-transform: uppercase;
  font-size: 0.625rem;
  font-weight: 800;
  line-height: 2;
  color: #617080;
  margin-top: 1.5rem;
}

.filters .statuses .status {
  display: flex;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.43;
  color: #1d364b;
  align-items: center;
  justify-content: flex-start;
  margin-top: 0.75rem;
  cursor: pointer;
}

.filters .statuses .status .icon {
  font-size: 1rem;
  margin-right: 0.5rem;
}

.filters .assignee .none {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.875rem;
  line-height: 1;
  letter-spacing: 0.3px;
  color: #8b9bac;
  cursor: pointer;
}

.filters .assignee .none .square {
  flex-shrink: 0;
  flex-grow: 0;
  margin-right: 0.5rem;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 6px;
  border: dashed 2px #afbcca;
}

.filters .assignee .member {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.875rem;
  line-height: 1;
  cursor: pointer;
  color: #2e4457;
}

.filters .assignee .member span {
  margin-left: auto;
  font-size: 0.875rem;
  color: rgb(214, 41, 41);
  opacity: 0.75;
  transition: all 150ms ease-in-out;
}

.filters .assignee .member span:hover {
  opacity: 1;
}

.reporting > div {
  font-size: 0.875rem;
  line-height: 1;
  letter-spacing: 0.3px;
  color: #8b9bac;
  cursor: pointer;
}
</style>
