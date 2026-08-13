<template>
  <div v-loading="loading">
    <div class="container">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div style="width: 100%" class="display-medium bb-col">
          Reporting Summary
        </div>
      </div>
      <div class="bb-row" style="margin-bottom: 2.625rem">
        <div class="bb-col" style="width: 16.67%">
          <ApolloSelect
            v-model="timeframe"
            placeholder="Timeframe"
            @change="($event) => updateTimeframe($event)"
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
            @change="($event) => updateAssignee($event)"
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
      <div class="bb-row stats" v-if="stats && stats.calls">
        <div class="bb-col" style="width: 16.67%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.calls.assigned) }}
            </div>
            <div class="title">Assigned</div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.calls.overdue) }}
            </div>
            <div class="title">Overdue</div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.calls.completed) }}
            </div>
            <div class="title">Calls Completed</div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.calls.reached) }}
            </div>
            <div class="title">Successfully Reached</div>
          </BbCard>
        </div>
      </div>
      <BbCard class="bb-card" style="margin-bottom: 3rem">
        <div class="display-caption">Assignee Breakdown</div>
        <BrandbotTable :data="stats.calls_users">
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
      <div class="bb-row stats" v-if="stats && stats.tasks">
        <div class="bb-col" style="width: 16.67%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.tasks.assigned) }}
            </div>
            <div class="title">Assigned</div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.tasks.overdue) }}
            </div>
            <div class="title">Overdue</div>
          </BbCard>
        </div>
        <div class="bb-col" style="width: 16.67%; margin-left: 4.17%">
          <BbCard class="bb-card">
            <div class="stat">
              {{ $filters.prettyNumber(stats.tasks.completed) }}
            </div>
            <div class="title">Completed</div>
          </BbCard>
        </div>
      </div>
      <BbCard class="bb-card">
        <div class="display-caption">Assignee Breakdown</div>
        <BrandbotTable :data="stats.tasks_users">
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
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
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
          label: '1 Day',
          value: 1,
        },
        {
          label: '7 Days',
          value: 7,
        },
        {
          label: '4 Weeks',
          value: 28,
        },
        {
          label: '12 Weeks',
          value: 84,
        },
      ],
      assignee: null,
      assignees: [],
      stats: {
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
  },
  created() {
    this.fetchTeamMembers();
    this.fetchStats();
  },
  methods: {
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
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    updateTimeframe(value) {
      this.timeframe = value;
      this.fetchStats();
    },
    updateAssignee(value) {
      this.assignee = value;
      this.fetchStats();
    },
    fetchStats() {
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
          this.stats = response.stats;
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
