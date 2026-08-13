<template>
  <div class="bb-container" :class="{ 'reporting-embedded': embedded }">
    <div
      v-if="$store.getters.contextAccount.pivot.permission !== 'admin'"
      :class="embedded ? 'reporting-embedded-panel' : 'card'"
    >
      <div
        v-if="!embedded"
        class="card-header card-header-merged card-header-secondary"
      >
        Reporting
      </div>
      <div :class="embedded ? '' : 'card-body'">
        <div
          v-if="embedded && !hideEmbeddedFilters"
          class="search-filters-container"
        >
          <div class="search-bar sales-insights-filters-bar reporting-toolbar">
            <div class="title">Tasks Reporting</div>
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              @click="show_calendar = !show_calendar"
            >
              Calendar
            </button>
          </div>
        </div>
        <div v-else class="reporting-toolbar">
          <div class="title">Tasks Reporting</div>
          <div>
            From: {{ $filters.humanDate(dates.start, false) }} - To:
            {{ $filters.humanDate(dates.end, false) }}
          </div>
          <button
            type="button"
            class="xpl-button xpl-button--secondary"
            @click="show_calendar = !show_calendar"
          >
            Calendar
          </button>
        </div>
        <div v-show="show_calendar">
          <input type="text" id="datepicker-value" hidden />
          <div id="datepicker"></div>
        </div>
        <div :class="embedded ? 'bb-container items-container' : 'datatable'">
          <div :class="embedded ? 'table-container' : ''">
            <table class="table bb-datatable">
              <thead>
                <tr>
                  <td></td>
                  <td>User</td>
                  <td>Complete Tasks</td>
                  <td>Complete Phone Call Reminders</td>
                  <td>Incomplete Tasks</td>
                  <td>Incomplete Phone Call Reminders</td>
                </tr>
              </thead>
              <tbody>
                <tr v-for="stat in stats" :key="stat.__id">
                  <td></td>
                  <td>{{ stat.first_name }} {{ stat.last_name }}</td>
                  <td>{{ $filters.prettyNumber(stat.complete_tasks) }}</td>
                  <td>{{ $filters.prettyNumber(stat.complete_phone) }}</td>
                  <td>{{ $filters.prettyNumber(stat.incomplete_tasks) }}</td>
                  <td>{{ $filters.prettyNumber(stat.incomplete_phone) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    <div
      v-if="$store.getters.contextAccount.pivot.permission === 'admin'"
      v-loading="loading"
    >
      <div
        v-if="embedded && !hideEmbeddedFilters"
        class="search-filters-container"
      >
        <div class="search-bar sales-insights-filters-bar">
          <ApolloSelect
            v-model="timeframe"
            placeholder="Timeframe"
            @change="fetchStatsAdmin"
            :choices="timeframeChoices"
            class="filters-dropdown"
            style="min-width: 190px"
          />
          <ApolloSelect
            v-model="assignee"
            filterable
            clearable
            placeholder="User or Group"
            value-key="uuid"
            @change="fetchStatsAdmin"
            :choices="assigneeChoices"
            class="filters-dropdown"
            style="min-width: 190px"
          />
        </div>
      </div>
      <div :class="embedded ? 'bb-container items-container' : 'container'">
        <div v-if="!embedded" class="bb-row" style="margin-bottom: 1.25rem">
          <div style="width: 100%" class="display-medium bb-col">
            Reporting Summary
          </div>
        </div>
        <div v-if="!embedded" class="bb-row" style="margin-bottom: 2.625rem">
          <div class="bb-col" style="width: 16.67%">
            <ApolloSelect
              v-model="timeframe"
              placeholder="Timeframe"
              @change="fetchStatsAdmin"
              :choices="timeframeChoices"
              style="width: 100%"
            />
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <ApolloSelect
              v-model="assignee"
              filterable
              clearable
              placeholder="User or Group"
              value-key="uuid"
              @change="fetchStatsAdmin"
              :choices="assigneeChoices"
              style="width: 100%"
            />
          </div>
        </div>
        <div class="bb-row" style="margin-bottom: 1.5rem">
          <div style="width: 100%" class="display-small bb-col">
            Phone Call Reminders
          </div>
        </div>
        <div class="bb-row stats" v-if="statsAdmin && statsAdmin.calls">
          <div class="bb-col" style="width: 16.67%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.calls.assigned) }}
              </div>
              <div class="title">Assigned</div>
            </BbCard>
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.calls.overdue) }}
              </div>
              <div class="title">Overdue</div>
            </BbCard>
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.calls.completed) }}
              </div>
              <div class="title">Calls Completed</div>
            </BbCard>
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.calls.reached) }}
              </div>
              <div class="title">Successfully Reached</div>
            </BbCard>
          </div>
        </div>
        <BbCard class="bb-card" style="margin-bottom: 3rem">
          <div class="display-caption">Assignee Breakdown</div>
          <BrandbotTable :data="statsAdmin.calls_users">
            <BrandbotTableColumn label="Name" width="250px">
              <template #default="scope">
                {{ scope.row.email || scope.row.group }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Assigned" width="125px">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.assigned) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Overdue" width="125px">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.overdue) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Completed" width="125px">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.completed) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn
              v-for="out in outcomes"
              :key="out"
              :label="columnName(out)"
              width="125px"
            >
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row[out]) }}
              </template>
            </BrandbotTableColumn>
          </BrandbotTable>
        </BbCard>

        <div class="bb-row" style="margin-bottom: 1.5rem">
          <div style="width: 100%" class="display-small bb-col">Tasks</div>
        </div>
        <div class="bb-row stats" v-if="statsAdmin && statsAdmin.tasks">
          <div class="bb-col" style="width: 16.67%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.tasks.assigned) }}
              </div>
              <div class="title">Assigned</div>
            </BbCard>
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.tasks.overdue) }}
              </div>
              <div class="title">Overdue</div>
            </BbCard>
          </div>
          <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
            <BbCard class="bb-card">
              <div class="stat">
                {{ $filters.prettyNumber(statsAdmin.tasks.completed) }}
              </div>
              <div class="title">Completed</div>
            </BbCard>
          </div>
        </div>
        <BbCard class="bb-card">
          <div class="display-caption">Assignee Breakdown</div>
          <BrandbotTable :data="statsAdmin.tasks_users">
            <BrandbotTableColumn label="Name">
              <template #default="scope">
                {{ scope.row.email || scope.row.group }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Assigned">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.assigned) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Overdue">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.overdue) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn label="Completed">
              <template #default="scope">
                {{ $filters.prettyNumber(scope.row.completed) }}
              </template>
            </BrandbotTableColumn>
          </BrandbotTable>
        </BbCard>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import moment from 'moment';
import flatpickr from 'flatpickr';

export default {
  emits: ['embedded-filter-choices'],
  props: {
    embedded: {
      type: Boolean,
      default: false,
    },
    hideEmbeddedFilters: {
      type: Boolean,
      default: false,
    },
    insightsTimeframe: {
      type: Number,
      default: null,
    },
    insightsAssignee: {
      type: Object,
      default: null,
    },
  },
  data() {
    return {
      show_calendar: false,
      stats: null,
      dates: {
        start: moment().format('Y-M-D'),
        end: moment().add(4, 'weeks').format('Y-M-D'),
      },
      outcomes: [
        'connected',
        'no-answer',
        'busy',
        'left-message',
        'left-voicemail',
        'wrong-number',
      ],
      loading: true,
      timeframe: 7,
      timeframes: [
        {
          label: 'Today',
          value: 1,
        },
        {
          label: 'Yesterday',
          value: 2,
        },
        {
          label: '7 Days',
          value: 7,
        },
        {
          label: '30 Days',
          value: 30,
        },
        {
          label: '60 Days',
          value: 60,
        },
        {
          label: '90 Days',
          value: 90,
        },
      ],
      assignee: null,
      assignees: [],
      statsAdmin: {
        calls: null,
        calls_users: [],
        tasks: null,
        tasks_users: [],
      },
    };
  },
  computed: {
    timeframeChoices() {
      return this.timeframes.map((item) => ({
        label: item.label,
        value: item.value,
      }));
    },
    assigneeChoices() {
      return this.assignees.map((group) => ({
        groupName: group.name,
        options: group.group.map((item) => ({
          label: item.email,
          value: item,
        })),
      }));
    },
    isAdmin() {
      return this.$store.getters.contextAccount.pivot.permission === 'admin';
    },
  },
  watch: {
    '$store.getters.featureFlags.useBridgeHub'(value) {
      if (this.embedded || value !== true) {
        return;
      }
      if (!this.$store.getters.featureFlags.hideReportingSection) {
        this.$router.replace({
          path: '/sales/tasks',
          query: { ...this.$route.query, tab: 'insights' },
        });
      }
    },
    insightsTimeframe(value) {
      if (!this.isAdmin || !this.hideEmbeddedFilters || value == null) {
        return;
      }
      this.timeframe = value;
      this.fetchStatsAdmin();
    },
    insightsAssignee(value) {
      if (!this.isAdmin || !this.hideEmbeddedFilters) {
        return;
      }
      this.assignee = value;
      this.fetchStatsAdmin();
    },
  },
  created() {
    if (this.hideEmbeddedFilters && this.isAdmin) {
      if (this.insightsTimeframe != null) {
        this.timeframe = this.insightsTimeframe;
      }
      this.assignee = this.insightsAssignee;
      this.$emit('embedded-filter-choices', {
        timeframeChoices: this.timeframeChoices,
        assigneeChoices: [],
      });
    }

    this.fetchStats();
    this.fetchTeamMembers();
    if (this.isAdmin) {
      this.fetchStatsAdmin();
    }
    this.dates.start = moment().format('Y-M-D');
    this.dates.end = moment().add(4, 'weeks').format('Y-M-D');
    this.$nextTick(() => {
      const $this = this;
      flatpickr('#datepicker-value', {
        mode: 'range',
        inline: true,
        dateFormat: 'Y-m-d',
        defaultDate: [$this.dates.start, $this.dates.end],
        maxDate: '2027-01-01',
        minDate: '2014-01-01',
        onChange(selectedDates) {
          if (selectedDates.length > 0) {
            $this.dates.start = moment(selectedDates[0]).format('Y-M-D');
          }

          if (selectedDates.length === 2) {
            $this.dates.end = moment(selectedDates[1]).format('Y-M-D');
            $this.fetchStats();
          }
        },
      });
    });
  },
  mounted() {
    if (!this.embedded) {
      // eslint-disable-next-line
      document.title = `Insights | ${this.$store.getters.brandName}`;
    }
  },
  methods: {
    fetchStats() {
      api
        .taskReporting(this.dates.start, this.dates.end)
        .then((response) => {
          this.stats = response.stats;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    columnName(column) {
      let name = column.replace('-', ' ');
      name = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
      return name;
    },
    fetchTeamMembers() {
      api
        .getTeamMembers()
        .then((response) => {
          this.assignees = response.multi;
          if (this.hideEmbeddedFilters && this.isAdmin) {
            this.$emit('embedded-filter-choices', {
              timeframeChoices: this.timeframeChoices,
              assigneeChoices: this.assigneeChoices,
            });
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchStatsAdmin() {
      this.loading = true;
      const payload = {
        timeframe: this.timeframe,
      };

      if (this.assignee && this.assignee.id) {
        payload.assignee_type = 'user';
        payload.assignee_uuid = this.assignee.uuid;
      }

      if (this.assignee && !this.assignee.id) {
        payload.assignee_type = 'group';
        payload.assignee_uuid = this.assignee.uuid;
      }

      api
        .reportingScheduledTask(payload)
        .then((response) => {
          this.statsAdmin = response.stats;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.container {
  padding-top: 2rem;
  max-width: 68.75rem;
  padding-bottom: 10rem;
}

.reporting-embedded {
  display: block;
  width: 100%;
}

.reporting-embedded-panel {
  width: 100%;
}

.reporting-embedded .items-container {
  display: block !important;
  padding: 0;
  margin: 0;
}

.reporting-embedded .table-container {
  width: 100%;
}

.reporting-toolbar {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.stats {
  margin-bottom: 1.375rem;
}

.stats .bb-card {
  height: 7.5rem;
  text-align: center;
}

.stats .bb-card .stat {
  font-size: 1.625rem;
  color: #00152a;
  margin-bottom: 0.625rem;
}

.stats .bb-card .title {
  font-size: 0.875rem;
  line-height: 1.43;
  color: #617080;
}
</style>
