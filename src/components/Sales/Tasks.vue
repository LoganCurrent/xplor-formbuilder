<template>
  <div class="bb-container" style="display: block; padding-bottom: 1rem">
    <div class="nav-subheader button-only">
      <div class="nav-inner"></div>
      <div class="dropdown" v-show="tab !== 'insights'">
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          data-test-create-button
          @click="create_dropdown = !create_dropdown"
        >
          Create New
        </button>
        <div
          :class="{
            'dropdown-menu': true,
            'dropdown-menu-right': true,
            show: create_dropdown,
          }"
        >
          <a
            class="dropdown-item"
            href="#"
            @click.stop="
              show_tasks_sidebar = true;
              scheduledTaskId = null;
              create_dropdown = false;
            "
          >
            <ApolloIcon icon="clipboard" /> Task
          </a>
          <a
            class="dropdown-item"
            href="#"
            @click.stop="
              show_phone_sidebar = true;
              scheduledTaskId = null;
              create_dropdown = false;
            "
          >
            <ApolloIcon icon="phone" /> Phone Call Reminder
          </a>
        </div>
      </div>
    </div>
    <div>
      <div class="main-item-list">
        <ApolloTabs v-model="tab" @change="(tab) => handleClick({ name: tab })">
          <template #default>
            <ApolloTab target="incomplete">Incomplete</ApolloTab>
            <ApolloTab target="complete">Complete</ApolloTab>
            <ApolloTab v-if="showInsightsTab" target="insights"
              >Insights</ApolloTab
            >
          </template>
        </ApolloTabs>
        <div class="main-item-list-inner">
          <div class="search-filters-container">
            <div class="search-bar">
              <svg
                :class="{ 'insights-search-placeholder': tab === 'insights' }"
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M7.40009 1.8501C4.33491 1.8501 1.8501 4.33491 1.8501 7.40009C1.8501 10.4653 4.33491 12.9501 7.40009 12.9501C8.66226 12.9501 9.82603 12.5288 10.7584 11.8191L12.8697 13.9304C13.1626 14.2233 13.6375 14.2233 13.9304 13.9304C14.2233 13.6375 14.2233 13.1626 13.9304 12.8697L11.8191 10.7584C12.5288 9.82603 12.9501 8.66226 12.9501 7.40009C12.9501 4.33491 10.4653 1.8501 7.40009 1.8501ZM10.3245 10.2019C11.0217 9.4744 11.4501 8.48727 11.4501 7.40009C11.4501 5.16334 9.63684 3.3501 7.40009 3.3501C5.16334 3.3501 3.3501 5.16334 3.3501 7.40009C3.3501 9.63684 5.16334 11.4501 7.40009 11.4501C8.48727 11.4501 9.4744 11.0217 10.2019 10.3245C10.2197 10.3021 10.239 10.2805 10.2597 10.2597C10.2805 10.239 10.3021 10.2197 10.3245 10.2019Z"
                  fill="#272431"
                />
              </svg>
              <input
                v-if="tab !== 'insights'"
                type="search"
                name="query"
                v-model="searchString"
                @input="searchTasks"
                class="form-control search-main"
                :placeholder="searchPlaceholder"
                autocomplete="off"
              />
              <input
                v-else
                type="search"
                class="form-control search-main insights-search-placeholder"
                placeholder="Search"
                disabled
                tabindex="-1"
                aria-hidden="true"
                autocomplete="off"
              />
            </div>
            <div class="filters-container" v-if="tab === 'incomplete'">
              <ApolloSelect
                class="filters-dropdown"
                @clear="onStatusClear"
                @change="onStatusChange"
                v-model="filter_status"
                placeholder="Status"
                clearable
                :choices="statusChoices"
                style="min-width: 190px"
              />
              <ApolloSelect
                class="filters-dropdown"
                @clear="onCampaignClear"
                @change="onCampaignChange"
                v-model="selectedCampaign"
                placeholder="Campaigns"
                clearable
                :choices="campaignChoices"
                style="min-width: 190px"
              />
              <ApolloSelect
                data-test-assignee
                class="filters-dropdown"
                @clear="onAssigneeClear"
                @change="assigneeSelected"
                v-model="filter_assigned"
                placeholder="Assignee"
                clearable
                :choices="assigneeChoices"
                style="min-width: 190px"
              />
            </div>
            <div class="filters-container" v-if="tab === 'complete'">
              <ApolloSelect
                class="filters-dropdown"
                @clear="onCompletionDateClear"
                @change="onCompletionDateChange"
                v-model="filter_status"
                placeholder="Completion Date"
                clearable
                :choices="completionDayChoices"
                style="min-width: 190px"
              />
              <ApolloSelect
                data-test-assignee
                class="filters-dropdown"
                @clear="onAssigneeClear"
                @change="assigneeSelected"
                v-model="filter_assigned"
                placeholder="Assignee"
                clearable
                :choices="assigneeChoices"
                style="min-width: 190px"
              />
            </div>
            <div
              class="filters-container"
              v-if="tab === 'insights' && isInsightsAdmin"
            >
              <ApolloSelect
                v-model="insightsTimeframe"
                placeholder="Timeframe"
                :choices="insightsTimeframeChoices"
                class="filters-dropdown"
                style="min-width: 190px"
              />
              <ApolloSelect
                v-model="insightsAssignee"
                filterable
                clearable
                placeholder="User or Group"
                value-key="uuid"
                :choices="insightsAssigneeChoices"
                class="filters-dropdown"
                style="min-width: 190px"
              />
            </div>
          </div>
          <Reporting
            v-if="tab === 'insights'"
            embedded
            hide-embedded-filters
            class="sales-insights-reporting"
            :insights-timeframe="isInsightsAdmin ? insightsTimeframe : null"
            :insights-assignee="isInsightsAdmin ? insightsAssignee : null"
            @embedded-filter-choices="onEmbeddedFilterChoices"
          />
          <div
            class="no-items"
            v-if="items.length === 0 && no_items && tab !== 'insights'"
          >
            No Tasks
          </div>
          <div
            class="bb-container items-container"
            v-if="tab !== 'insights'"
            v-loading="itemsLoading"
          >
            <div class="table-container">
              <table class="xpl-table">
                <thead
                  class="xpl-table thead"
                  data-test-table-header
                  v-if="items.length > 0"
                >
                  <tr>
                    <th class="status-column" style="width: 1rem">Status</th>
                    <th style="width: 2rem">
                      {{
                        tab === 'incomplete' ? 'Due Date' : 'Completetion Date'
                      }}
                    </th>
                    <th style="width: 3rem">Customer Name</th>
                    <th>Campaign</th>
                    <th>Task</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody class="table-body">
                  <tr
                    v-for="item in items"
                    :key="item.id"
                    @click.stop="showCalendarItem(item)"
                    :data-test-task-item="item.id"
                  >
                    <td class="status-icon">
                      <svg
                        class="item-icon"
                        data-test-status-incomplete
                        v-if="!item.complete && !item.overdue"
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M16.2529 10.0654C16.5824 9.73587 16.5824 9.20163 16.2529 8.87213C15.9234 8.54262 15.3891 8.54262 15.0596 8.87213L10.5938 13.338L8.94037 11.6846C8.61087 11.3551 8.07663 11.3551 7.74713 11.6846C7.41762 12.0141 7.41762 12.5484 7.74713 12.8779L9.99713 15.1279C10.3266 15.4574 10.8609 15.4574 11.1904 15.1279L16.2529 10.0654Z"
                          fill="#999BA8"
                        />
                        <path
                          fill-rule="evenodd"
                          clip-rule="evenodd"
                          d="M3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12ZM4.6875 12C4.6875 7.96142 7.96142 4.6875 12 4.6875C16.0386 4.6875 19.3125 7.96142 19.3125 12C19.3125 16.0386 16.0386 19.3125 12 19.3125C7.96142 19.3125 4.6875 16.0386 4.6875 12Z"
                          fill="#999BA8"
                        />
                      </svg>
                      <svg
                        class="item-icon"
                        data-test-status-complete
                        v-if="item.complete"
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          fill-rule="evenodd"
                          clip-rule="evenodd"
                          d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02943 16.9706 3 12 3C7.02943 3 3 7.02943 3 12C3 16.9706 7.02943 21 12 21ZM16.2528 10.0654C16.5823 9.73587 16.5823 9.20163 16.2528 8.87213C15.9233 8.54263 15.3892 8.54263 15.0597 8.87213L10.5938 13.338L8.94037 11.6846C8.61087 11.3551 8.07663 11.3551 7.74713 11.6846C7.41763 12.0141 7.41763 12.5484 7.74713 12.8779L9.99713 15.1278C10.3266 15.4573 10.8609 15.4573 11.1904 15.1278L16.2528 10.0654Z"
                          fill="#37B88F"
                        />
                      </svg>
                      <svg
                        class="item-icon"
                        data-test-status-overdue
                        v-if="!item.complete && item.overdue"
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          fill-rule="evenodd"
                          clip-rule="evenodd"
                          d="M4.6875 12C4.6875 10.0606 5.45792 8.20064 6.82929 6.82929C8.20064 5.45792 10.0606 4.6875 12 4.6875C13.9394 4.6875 15.7994 5.45792 17.1707 6.82929C18.5421 8.20064 19.3125 10.0606 19.3125 12C19.3125 13.9394 18.5421 15.7994 17.1707 17.1707C15.7994 18.5421 13.9394 19.3125 12 19.3125C10.0606 19.3125 8.20064 18.5421 6.82929 17.1707C5.45792 15.7994 4.6875 13.9394 4.6875 12ZM12 3C9.61305 3 7.32387 3.94821 5.63604 5.63604C3.94821 7.32387 3 9.61305 3 12C3 14.3869 3.94821 16.6762 5.63604 18.364C7.32387 20.0517 9.61305 21 12 21C14.3869 21 16.6762 20.0517 18.364 18.364C20.0517 16.6762 21 14.3869 21 12C21 9.61305 20.0517 7.32387 18.364 5.63604C16.6762 3.94821 14.3869 3 12 3ZM12.5625 8.71664C12.5625 8.49286 12.4736 8.27825 12.3154 8.12002C12.1571 7.96179 11.9425 7.87289 11.7188 7.87289C11.495 7.87289 11.2804 7.96179 11.1221 8.12002C10.9639 8.27825 10.875 8.49286 10.875 8.71664V12.6541C10.875 12.8226 10.9255 12.9873 11.02 13.1268C11.1144 13.2664 11.2485 13.3745 11.4049 13.4371L14.2174 14.5621C14.4234 14.6374 14.6506 14.6294 14.8509 14.54C15.0511 14.4506 15.2087 14.2867 15.2902 14.083C15.3716 13.8794 15.3706 13.6521 15.2874 13.4492C15.2041 13.2463 15.045 13.0838 14.844 12.9961L12.5625 12.0826V8.71664Z"
                          fill="#F1BBAC"
                        />
                      </svg>
                    </td>
                    <td class="item-row-cell date-columns" data-test-due-date>
                      {{
                        tab === 'complete'
                          ? item.last_completed_at
                            ? $filters.humanDate(item.last_completed_at, false)
                            : '-'
                          : $filters.humanDate(item.scheduled_at_day, false)
                      }}
                    </td>
                    <td class="item-row-cell" data-test-name>
                      <span data-test-associate-contact
                        >{{ item.associated_contact_name }}
                      </span>
                    </td>
                    <td class="item-row-cell txt-wrap">
                      {{
                        item.associated_campaign_name
                          ? item.associated_campaign_name
                          : '-'
                      }}
                    </td>
                    <td class="item-row-cell txt-wrap" data-test-task>
                      <span data-test-txt-wrap>{{ item.name }}</span>
                    </td>

                    <td class="item-row-cell">
                      <span class="assignee-name grey-text">
                        {{ item.assigned_user_name }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="Pagination" v-if="items.length > 0">
              <span style="font-size: 12px"
                >Showing
                <span style="font-weight: 600">
                  {{ items.length }}
                </span>
                of
                <span style="font-weight: 600">{{ page.total_count }}</span>
                results</span
              >
              <ApolloPagination
                :totalItems="page.total_count"
                :rowsPerPage="page.limit"
                :currentPage="page.current_page"
                @pageChange="loadMore"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
    <TasksSidebarV2
      v-if="show_tasks_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
    <PhoneCallsSidebarV2
      v-if="show_phone_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import TasksSidebarV2 from '@/components/Tasks/TasksSidebarV2.vue';
import PhoneCallsSidebarV2 from '@/components/Tasks/PhoneCallsSidebarV2.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import Reporting from '@/components/Settings/Reporting.vue';

import _ from 'lodash';
export default {
  name: 'SalesTasks',
  components: {
    TasksSidebarV2,
    PhoneCallsSidebarV2,
    ApolloPagination,
    Reporting,
  },
  data() {
    return {
      show_tasks_sidebar: false,
      show_phone_sidebar: false,
      scheduledTaskId: null,
      create_dropdown: false,
      filters: {
        tasks: 'tasks',
      },
      items: [],
      filter_assigned: null,
      filter_status: '',
      filter_campaign: null,
      no_items: false,
      itemsLoading: false,
      members: [],
      filter_data: null,
      statuses: [
        {
          label: 'Due Today',
          value: 'duetoday',
          id: 1,
        },
        {
          label: 'Overdue',
          value: 'overdue',
          id: 4,
        },
      ],
      completionDays: [
        { label: 'Today', value: 'today', id: 1 },
        { label: 'Last 7 Days', value: '7days', id: 2 },
        { label: 'Last 14 Days', value: '14days', id: 3 },
      ],
      camapignsList: [],
      selectedCampaign: null,
      tab: 'incomplete',
      page: {
        limit: 10,
        offset: 0,
        current_page: 1,
        total_count: 0,
      },
      searchString: '',
      allowedStatuses: ['duetoday', 'overdue', 'today', '7days', '14days'],
      insightsTimeframe: 7,
      insightsAssignee: null,
      insightsTimeframeChoices: [],
      insightsAssigneeChoices: [],
    };
  },
  computed: {
    statusChoices() {
      return this.statuses.map((status) => ({
        label: status.label,
        value: status.value,
      }));
    },
    campaignChoices() {
      return this.camapignsList.map((campaign) => ({
        label: campaign.name,
        value: campaign.id,
      }));
    },
    completionDayChoices() {
      return this.completionDays.map((day) => ({
        label: day.label,
        value: day.value,
      }));
    },
    assigneeChoices() {
      return this.members.map((group) => ({
        groupName: group.label,
        options: group.group.map((item) => ({
          label: !item.first_name
            ? item.email
            : `${item.first_name} ${item.last_name}`,
          value: item.uuid,
        })),
      }));
    },
    showInsightsTab() {
      return (
        this.$store.getters.featureFlags.useBridgeHub &&
        !this.$store.getters.featureFlags.hideReportingSection
      );
    },
    searchPlaceholder() {
      if (this.tab === 'complete') {
        return 'Search for complete tasks';
      }

      return 'Search for incomplete tasks';
    },
    isInsightsAdmin() {
      return this.$store.getters.contextAccount.pivot.permission === 'admin';
    },
  },
  mounted() {
    this.updateDocumentTitle();

    EventBus.$on('calendar.task_sidebar.close', (refresh) => {
      this.page.offset = 0;
      this.page.current_page = 1;
      this.show_tasks_sidebar = false;
      this.show_phone_sidebar = false;
      if (refresh) {
        this.fetchItemsFiltered(this.filters.emails ? 'emails' : 'tasks', true);
      }
    });
  },
  beforeUnmount() {
    document.title = this.$store.getters.brandName;

    EventBus.$off('calendar.task_sidebar.close');
  },
  created() {
    const type = 'tasks';
    this.filters[type] = true;

    const q = this.$route?.query || {};
    const hasKeys = Object.keys(q).length > 0;
    if (!this.syncInvalidInsightsTabQuery()) {
      this.tab = this.resolveTabFromQuery(q.tab || 'incomplete');
    }

    if (hasKeys) {
      this.itemsLoading = true;
    }

    this.fetchTeamMembers();
    this.fetchCampaignsList();
  },
  watch: {
    tab() {
      this.updateDocumentTitle();
    },
    showInsightsTab(available) {
      if (available) {
        const q = this.$route?.query || {};
        this.tab = this.resolveTabFromQuery(q.tab);
      } else {
        this.syncInvalidInsightsTabQuery();
      }
    },
    '$route.query': {
      handler() {
        this.applyQueryFilters();
      },
      deep: true,
      immediate: false,
    },
  },
  methods: {
    updateDocumentTitle() {
      if (this.tab === 'insights') {
        document.title = `Insights | ${this.$store.getters.brandName}`;
      } else {
        document.title = `Calendar List View | ${this.$store.getters.brandName}`;
      }
    },
    formatIsoDate(date) {
      return date.toISOString().split('T')[0];
    },
    toPastDate(date, days = 1) {
      return new Date(
        Date.UTC(
          date.getUTCFullYear(),
          date.getUTCMonth(),
          date.getUTCDate() - days,
          0,
          0,
          0
        )
      );
    },
    updateQueryFilters(patch) {
      const currentQuery = this.$route?.query || {};
      const next = { ...currentQuery, ...patch };

      Object.keys(next).forEach((key) => {
        if (next[key] === null || next[key] === undefined || next[key] === '') {
          delete next[key];
        }
      });
      this.$router.push({ query: next });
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
    async fetchItemsFiltered(filter, closed = false) {
      this.itemsLoading = true;
      // Let's see if filtered
      let assignee = '';
      let assigneeType = '';
      if (this.filter_data?.email) {
        assignee = this.filter_data.id;
        assigneeType = this.filter_data.type;
      }

      const statuses = this.tab === 'complete' ? 'complete' : 'incomplete';
      let startDate = '';
      let endDate = '';

      const today = new Date();
      if (this.filter_status === 'overdue' && this.tab === 'incomplete') {
        const yesterdayUTC = this.toPastDate(today);
        startDate = this.formatIsoDate(new Date(Date.UTC(1980, 0, 1, 0, 0, 0)));
        endDate = this.formatIsoDate(yesterdayUTC);
      } else if (
        this.filter_status === 'duetoday' ||
        this.filter_status === 'today'
      ) {
        const todayFormatted = this.formatIsoDate(today);
        startDate = todayFormatted;
        endDate = todayFormatted;
      } else if (this.filter_status === '7days' && this.tab === 'complete') {
        const yesterdayUTC = this.toPastDate(today, 7);
        startDate = this.formatIsoDate(yesterdayUTC);
        endDate = this.formatIsoDate(today);
      } else if (this.filter_status === '14days' && this.tab === 'complete') {
        const yesterdayUTC = this.toPastDate(today, 14);
        startDate = this.formatIsoDate(yesterdayUTC);
        endDate = this.formatIsoDate(today);
      }

      const campaign = this.selectedCampaign || '';
      const search = this.searchString || '';

      if (!filter) {
        filter = this.filters.emails ? 'emails' : 'tasks';
      }

      try {
        const response = await api.getCalendarItems2(
          startDate,
          endDate,
          this.page.offset,
          assignee,
          statuses,
          campaign,
          assigneeType,
          search
        );
        this.page = response.pagination;
        this.page.current_page =
          Math.floor(this.page.offset / this.page.limit) + 1;

        if (this.page.offset && !closed) {
          this.items = response.tasks;
        } else {
          this.items = response.tasks;
        }
        if (response.tasks.length === 0) {
          this.no_items = true;
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.itemsLoading = false;
    },
    async fetchTeamMembers() {
      try {
        const response = await api.getTeamMembers();
        this.members = response.multi;
        const label_groups = response.multi || [];
        this.members = label_groups.map((x) => ({ ...x, label: x.name }));
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.applyQueryFilters();
      }
    },
    assigneeSelected(uuid) {
      if (!uuid) return;
      const element = this.members
        .flatMap((x) => x.group)
        .find((x) => x.uuid === uuid);

      if (!element) {
        return;
      }

      const groups = this.members.find((x) => x.label === 'Groups');
      const isGroup = groups?.group.find((x) => x.uuid === uuid);
      const type = isGroup ? 'group' : 'user';
      const id = element.id;

      this.filter_data = {
        type,
        id,
        first_name: element.first_name,
        last_name: element.last_name,
        email: element.email,
        name: element.name,
      };
      this.updateQueryFilters({
        assignee_id: String(id),
        assignee_type: type,
        page: null,
      });
    },
    onAssigneeClear() {
      this.filter_assigned = null;
      this.filter_data = null;
      this.updateQueryFilters({
        assignee_id: null,
        assignee_type: null,
        page: null,
      });
    },
    loadMore(e) {
      this.updateQueryFilters({
        page: e === 1 ? null : e,
      });
    },
    handleClick(e) {
      this.tab = e.name ? e.name : 'incomplete';

      this.updateQueryFilters({
        page: null,
        tab: this.tab === 'incomplete' ? null : this.tab,
        filter_status: null,
      });
    },
    onStatusChange(e) {
      this.updateQueryFilters({
        filter_status: e,
        page: null,
      });
    },
    onStatusClear() {
      this.onStatusChange(null);
    },
    onCampaignChange(e) {
      this.updateQueryFilters({
        campaign_id: e,
        page: null,
      });
    },
    onCampaignClear() {
      this.onCampaignChange(null);
    },
    onCompletionDateChange(e) {
      this.updateQueryFilters({
        filter_status: e,
        page: null,
      });
    },
    onCompletionDateClear() {
      this.onCompletionDateChange(null);
    },
    async fetchCampaignsList() {
      try {
        const response = await api.getCampaignsList();
        this.camapignsList = response.campaigns.filter(
          (c) => c.is_archived === 0
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    searchTasks: _.debounce(function (e) {
      this.searchString = e.target.value;
      const val = (this.searchString || '').trim();
      const current =
        typeof this.$route?.query?.search === 'string'
          ? this.$route.query.search
          : '';
      if (val === current) return;

      if (!val || val.length > 2) {
        this.updateQueryFilters({
          search: val || null,
          page: null,
        });
      }
    }, 300),
    onEmbeddedFilterChoices({ timeframeChoices, assigneeChoices }) {
      this.insightsTimeframeChoices = timeframeChoices;
      this.insightsAssigneeChoices = assigneeChoices;
    },
    resolveTabFromQuery(tab) {
      const normalizedTab =
        typeof tab === 'string' ? tab.toLowerCase() : 'incomplete';

      if (normalizedTab === 'insights' && this.showInsightsTab) {
        return 'insights';
      }
      if (normalizedTab === 'complete') {
        return 'complete';
      }
      return 'incomplete';
    },
    syncInvalidInsightsTabQuery() {
      if (this.$store.getters.featureFlags.useBridgeHub === null) {
        return false;
      }

      const q = this.$route?.query || {};
      const queryTab = typeof q.tab === 'string' ? q.tab.toLowerCase() : '';

      if (queryTab !== 'insights' || this.showInsightsTab) {
        return false;
      }

      this.tab = 'incomplete';

      if (!this.$store.getters.featureFlags.useBridgeHub) {
        const query = { ...q };
        delete query.tab;
        this.$router.push({ path: '/sales/insights', query });
      } else {
        this.updateQueryFilters({
          tab: null,
          filter_status: null,
          page: null,
        });
      }
      return true;
    },
    applyQueryFilters(refresh = true) {
      if (this.syncInvalidInsightsTabQuery()) {
        return;
      }

      const q = this.$route?.query || {};

      // Tab filter
      this.tab = this.resolveTabFromQuery(q.tab);

      // Date filter
      const status =
        typeof q.filter_status === 'string'
          ? q.filter_status.toLowerCase()
          : '';
      this.filter_status =
        status && this.allowedStatuses.includes(status) ? status : '';

      // Campaign filter
      const campaignId =
        q.campaign_id && /^\d+$/.test(q.campaign_id)
          ? Number(q.campaign_id)
          : '';
      this.selectedCampaign = campaignId;

      // Search
      this.searchString = typeof q.search === 'string' ? q.search : '';

      // Pagination
      const pageNumber =
        q.page && /^\d+$/.test(q.page) ? Math.max(1, Number(q.page)) : 1;
      const pageLimit = q.limit && /^\d+$/.test(q.limit) ? Number(q.limit) : 10;
      this.page.limit = pageLimit;
      this.page.offset = (pageNumber - 1) * pageLimit;
      this.page.current_page = pageNumber;

      // Assignee (user or group)
      const type =
        q.assignee_type === 'user' || q.assignee_type === 'group'
          ? q.assignee_type
          : '';
      const idNum =
        q.assignee_id && /^\d+$/.test(q.assignee_id)
          ? Number(q.assignee_id)
          : '';

      if (type && idNum && Array.isArray(this.members) && this.members.length) {
        const list = this.members.flatMap((x) => x.group);
        const element = list.find((x) => Number(x.id) === Number(idNum));
        if (element) {
          this.filter_data = {
            type: type,
            id: element.id,
            first_name: element.first_name,
            last_name: element.last_name,
            email: element.email,
            name: element.name,
          };
          this.filter_assigned = element.uuid;
        } else {
          this.filter_data = null;
          this.filter_assigned = null;
        }
      } else {
        this.filter_data = null;
        this.filter_assigned = null;
      }

      if (refresh && this.tab !== 'insights') {
        this.fetchItemsFiltered(this.filters.emails ? 'emails' : 'tasks');
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.nav-subheader {
  justify-content: space-between;
  position: fixed;
  z-index: 100;
}

.nav-inner {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.dropdown-item {
  display: flex;
  align-items: center;
  transition: none;
}

.dropdown-item.search:hover {
  cursor: initial;
}

.dropdown-item :deep(xpl-icon) {
  color: #cdd7e2;
  margin-right: 1rem;
}

.dropdown-item:hover :deep(xpl-icon) {
  color: white;
}

.main-item-list {
  padding: 0rem 10rem;
  margin: 0;

  #app.growth-hub-active & {
    padding: 0 1.5rem;
  }
}

.main-item-list-inner {
  margin-top: 50px;
  #app.growth-hub-active & {
    margin-top: 0;
  }
  width: 100%;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
}

.sales-insights-reporting {
  width: 100%;
}

.sales-insights-reporting :deep(.bb-container) {
  display: block;
}

.sales-insights-reporting :deep(.container) {
  padding-top: 0;
  max-width: none;
  padding-bottom: 0;
}
.search-bar {
  flex: 50%;
}
.insights-search-placeholder {
  visibility: hidden;
  pointer-events: none;
}
.search-bar input {
  border-radius: 73px;
  border: 1px solid var(--stroke, #e1e2e8);
  background: var(--foreground, #fff);
  height: 44px;
}

.search-main {
  border-radius: 73px;
  &:hover {
    border-color: var(--xpl-color-secondary-lm);
  }
  &:focus {
    border-color: var(--xpl-color-secondary-lm);
  }
}

.search-bar svg {
  position: relative;
  top: 36px;
  left: 15px;
}

.xpl-button--success {
  --tw-bg-opacity: 1;
  background-color: rgba(36, 120, 93, var(--tw-bg-opacity));
  --tw-text-opacity: 1;
  color: rgba(255, 255, 255, var(--tw-text-opacity));
  border-color: rgba(36, 120, 93, var(--tw-bg-opacity));
  &:hover {
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
    color: white;
  }
  &:active {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }
  &:focus {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }
}

.no-items {
  margin-top: 100px;
  text-align: center;
  color: #1d364b;
  font-size: 1.25rem;
  font-weight: 700;
}
.search-filters-container {
  display: flex;
  gap: 10px;
  justify-content: space-between;
  align-items: center;
}

.item-row {
  background: #fff;
  display: flex;
  padding: 16px;
  align-items: flex-start;
  gap: 16px;
  align-self: stretch;
  border-bottom: 1px solid #e4e6eb;
}

.item-row-cell {
  max-width: 175px;
  line-height: 20px;
  font-size: 0.87rem;
  color: #6a6d7d;
}

.black-text {
  color: #272431;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  line-height: 16px;
}

.txt-wrap {
  white-space: pre-wrap;
  word-wrap: break-word;
}
.contact-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 15%;
  position: relative;
  top: 2px;
}

.task-due-date {
  width: 25%;
}

.hove-border {
  cursor: pointer;
  border: 1px solid transparent;
  border-bottom: 1px solid #e4e6eb;
  &:hover {
    border: 1px solid var(--xpl-color-secondary-lm);
  }
}

.row-container {
  width: 100%;
  max-width: 1362px;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  padding: 0;
  margin: 0;
  gap: 1rem;
}

.status-icon {
  position: relative;
  top: 3px;
}

.filters-dropdown {
  color: #272431;
}

.items-container {
  display: block !important;
}

.button-only {
  background: none;
  border: none;
  #app.growth-hub-active & {
    margin-top: 0.5rem;
    padding-bottom: 0;
    position: relative;
  }
}
.Pagination {
  display: flex;
  justify-content: space-between;
  margin: 10px 0px;
}
.xpl-table {
  border-radius: 68px;
  border: 1px solid var(--xpl-color-gray-100);
}
.xpl-table thead {
  background-color: var(--xpl-color-gray-100);
  color: #6a6d7d;
  line-height: 1rem;
}
.xpl-table thead > th {
  position: sticky;
  top: 0;
  color: var(--xpl-color-gray-600);
}
.table-container {
  position: relative;
  max-height: 65vh;
  overflow-y: auto;
}
th {
  position: sticky;
  top: 0;
  background-color: var(--xpl-color-gray-100);
  z-index: 10;
}
.filters-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
</style>
