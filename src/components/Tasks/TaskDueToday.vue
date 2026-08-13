<template>
  <div class="xpl-data-card">
    <div class="card-header">
      <div class="wrapper-name">
        <div class="card-title">
          <div>Tasks due today</div>
        </div>
        <div>
          <xpl-tooltip
            text="Tasks and phone call reminders that are due today"
            position="bottom-middle"
            hide-arrow="false"
          >
            <xpl-icon icon="circle-info" :size="16"></xpl-icon>
          </xpl-tooltip>
        </div>
      </div>
      <xpl-icon icon="chevron-right" :size="16" @click="goToTasks"></xpl-icon>
    </div>
    <ApolloTabs id="today-tasks-tabs" v-model="tab">
      <ApolloTab target="my-tasks">My Tasks</ApolloTab>
      <ApolloTab target="all-tasks">All Tasks</ApolloTab>
    </ApolloTabs>
    <div class="tasks-list-wrapper">
      <TasksList
        :tasks="tasks"
        :completed="completed"
        :total="total"
        :loading="loading"
      />
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import moment from 'moment';
import TasksList from './TasksList.vue';

export default {
  components: { TasksList },
  props: ['refresh'],
  data() {
    return {
      tab: 'my-tasks',
      startDate: null,
      endDate: null,
      offset: 10,
      tasks: [],
      completed: 0,
      total: 0,
      loading: false,
    };
  },
  created() {
    this.startDate = moment().format('yyyy-MM-DD');
    this.endDate = moment().format('yyyy-MM-DD');
    this.fetchTasks();
  },
  watch: {
    tab() {
      this.fetchTasks();
    },
    refresh() {
      if (this.refresh) {
        this.fetchTasks();
      }
    },
  },
  methods: {
    fetchTasks() {
      const assignee = this.tab === 'my-tasks' ? this.$store.state.user.id : '';
      this.loading = true;
      api
        .getTodaysTasks(assignee)
        .then((response) => {
          this.tasks = response.tasks;
          this.completed = response.meta.completed;
          this.total = response.meta.total;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.tasks = [];
          this.completed = 0;
          this.total = 0;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    goToTasks() {
      const assignee = this.tab === 'my-tasks' ? this.$store.state.user.id : '';

      const query = {
        filter_status: 'duetoday',
      };

      if (assignee) {
        query.assignee_id = assignee;
        query.assignee_type = 'user';
      }

      this.$router.push({
        name: 'sales-tasks',
        query,
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.card-title {
  display: flex;
  align-items: center;
  margin-bottom: 0;
  xpl-icon {
    margin-left: 5px;
  }
  div {
    font-size: 16px;
    font-weight: 500;
    color: #302d3b;
  }
}
.card-header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 0;
  background-color: white;
  xpl-icon {
    cursor: pointer;
  }
}
.xpl-data-card {
  flex-direction: column;
  max-width: none;
  height: 100%;
  border: 1px solid var(--xpl-color-stroke-lm);
  padding: 1.5rem;
}

#today-tasks-tab {
  height: 220px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }
}

.wrapper-name {
  display: flex;
  align-items: center;
  gap: 6px;
  xpl-icon {
    cursor: pointer;
  }
}

.tasks-list-wrapper {
  margin: 1.5rem 0;
}
</style>
