<template>
  <div v-loading="loading">
    <div class="info-numbers">{{ completed }} out of {{ total }} complete</div>
    <xpl-list class="hydrated list" v-if="tasks?.length">
      <a
        v-for="task in tasks"
        :key="taskKey(task)"
        class="xpl-list-item"
        href="#"
        data-test-list-item
        @click="openTaskSidebar(task)"
        ><div class="xpl-list-item-content">
          <div class="list-content">
            <div class="checkmark">
              <xpl-icon
                v-if="task.task_complete"
                data-test-task-completed
                class="checkmark-icon"
                icon="circle-check-1"
                size="20"
                color="#24785D"
              ></xpl-icon>
              <div
                v-else
                data-test-task-not-completed
                class="uncompleted-task"
              ></div>
            </div>
            <div class="list-item-content">
              <h4>{{ task.task_name }}</h4>
              <div class="task-info">
                <xpl-tooltip
                  text="Opted in Email"
                  position="top-middle"
                  hide-arrow="false"
                  v-if="task.email_optin"
                  ><EmailOn data-test-email-on
                /></xpl-tooltip>
                <xpl-tooltip
                  text="Opted out Email"
                  position="top-middle"
                  hide-arrow="false"
                  v-else
                  ><EmailOff data-test-email-off
                /></xpl-tooltip>
                <xpl-tooltip
                  text="Opted in SMS"
                  position="top-middle"
                  hide-arrow="false"
                  v-if="task.brandbot_phone && !task.unsubscribed_sms_at"
                  ><PhoneOn data-test-phone-on
                /></xpl-tooltip>
                <xpl-tooltip
                  text="Opted out SMS"
                  position="top-middle"
                  hide-arrow="false"
                  v-else
                  ><PhoneOff data-test-phone-off
                /></xpl-tooltip>
                <div class="contact-name">
                  <div v-if="task.first_name || task.last_name">
                    {{ task.first_name || '' }} {{ task.last_name || '' }}
                  </div>
                  <div v-else>-</div>
                </div>
                <div class="campaign-name">
                  {{ task.campaign_name || '-' }}
                </div>
              </div>
            </div>
          </div>
        </div></a
      >
    </xpl-list>
    <div v-else class="empty-list">No tasks due today.</div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import EmailOff from './Icons/EmailOff.vue';
import EmailOn from './Icons/EmailOn.vue';
import PhoneOff from './Icons/PhoneOff.vue';
import PhoneOn from './Icons/PhoneOn.vue';

export default {
  props: ['tasks', 'completed', 'total', 'loading'],
  components: {
    EmailOff,
    PhoneOff,
    EmailOn,
    PhoneOn,
  },
  methods: {
    openTaskSidebar(item) {
      EventBus.$emit('open.sidebar.task', item);
    },
    taskKey(task) {
      const safeValue = (val) => (val != null ? String(val) : 'none');

      return [
        task.task_id,
        safeValue(task.email_optin),
        safeValue(task.unsubscribed_sms_at),
        safeValue(task.brandbot_phone),
      ].join('-');
    },
  },
};
</script>
<style lang="scss" scoped>
.checkmark-icon {
  color: #24785d;
}
.list-content {
  display: flex;
  align-items: center;
  width: 100%;

  .list-item-content {
    width: 92%;
  }
  h4 {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }
}

.task-info {
  display: flex;
  align-items: center;
  gap: 5px;
}

.checkmark {
  margin-right: 16px;
}

.contact-name {
  padding-right: 10px;
  padding-left: 10px;
  border-right: 1px solid #e1e2e8;
  color: #6a6d7d;
}

.campaign-name {
  color: #6a6d7d;
  padding-left: 10px;
}

h4 {
  font-size: 14px;
  color: #302d3b;
  font-weight: 500;
}

.uncompleted-task {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid #6a6d7d;
}

.item {
  display: flex;
  align-items: center;
  margin-right: 5px;
}

.info-numbers {
  font-size: 14px;
  margin-bottom: 15px;
  color: #6a6d7d;
}

.list {
  height: 184px;
  max-height: 184px;
  overflow-y: scroll;
  display: block;
}

.empty-list {
  height: 150px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6a6d7d;
}

.list::-webkit-scrollbar {
  display: none;
}

.xpl-list-item {
  width: 100%;
  padding: 8px 16px;
  margin-bottom: 0.5rem;
}

.xpl-list-item-content {
  width: 100%;
}
</style>
