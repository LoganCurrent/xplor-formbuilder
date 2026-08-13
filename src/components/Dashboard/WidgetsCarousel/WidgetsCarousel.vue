<template>
  <div
    class="slider-container"
    tabindex="0"
    @keydown.left.prevent="goLeft"
    @keydown.right.prevent="goRight"
  >
    <div class="cards-wrapper" :class="{ 'slide-2': currentSlide === 2 }">
      <div class="slider-card slider-card-1" @click="goLeft">
        <TodaysSnapshot />
      </div>
      <div class="slider-card slider-card-2">
        <TaskDueToday :refresh="refresh" />
      </div>
      <div class="slider-card slider-card-3" @click="goRight">
        <EmailDailySchedule />
      </div>
    </div>
    <div class="right-gradient-overlay" v-if="currentSlide === 1"></div>
    <div class="left-gradient-overlay" v-else></div>
    <div class="dots">
      <span
        data-test-dot
        v-for="n in 2"
        :key="n"
        class="dot"
        :class="{ active: currentSlide === n }"
        @click="currentSlide = n"
      ></span>
    </div>
    <TasksSidebarV2
      v-if="show_task_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
    <PhoneCallsSidebarV2
      v-if="show_phone_sidebar"
      :scheduledTaskId="scheduledTaskId"
    />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import TaskDueToday from '../../Tasks/TaskDueToday.vue';
import TodaysSnapshot from '../TodaysSnapshot/TodaysSnapshot.vue';
import EmailDailySchedule from '../components/EmailDailyScheduleSection/EmailDailySchedule.vue';
import TasksSidebarV2 from '../../Tasks/TasksSidebarV2.vue';
import PhoneCallsSidebarV2 from '../../Tasks/PhoneCallsSidebarV2.vue';

export default {
  components: {
    TaskDueToday,
    TodaysSnapshot,
    EmailDailySchedule,
    TasksSidebarV2,
    PhoneCallsSidebarV2,
  },
  data() {
    return {
      currentSlide: 1,
      show_task_sidebar: false,
      scheduledTaskId: '',
      show_phone_sidebar: false,
      refresh: false,
    };
  },
  mounted() {
    EventBus.$on('open.sidebar.task', (task) => {
      if (task.phone_call) {
        this.show_phone_sidebar = true;
      } else {
        this.show_task_sidebar = true;
      }
      this.scheduledTaskId = task.task_id;
    });
    EventBus.$on('calendar.task_sidebar.close', (refresh) => {
      this.show_task_sidebar = false;
      this.show_phone_sidebar = false;
      if (refresh) {
        this.refresh = refresh;
      }
    });
  },
  methods: {
    goLeft() {
      this.currentSlide = 1;
    },
    goRight() {
      this.currentSlide = 2;
    },
  },
};
</script>
<style scoped>
.slider-container {
  overflow: hidden;
  box-sizing: border-box;
  position: relative;
  max-width: calc(100vw - var(--scrollbar-width, 0px));
}

.slider-container:focus-visible {
  outline: none;
  border: none;
}

.cards-wrapper {
  display: flex;
  column-gap: 2rem;
  padding-left: 2rem;
  transition: transform 0.5s ease;
}

.slider-card {
  height: 370px;
}

.slider-card-1,
.slider-card-3 {
  flex: 0 0 554px;
}

.slider-card-2 {
  flex: 0 0 calc(100vw - 554px - 12rem);
}

.cards-wrapper.slide-2 {
  transform: translateX(calc(-470px - 2rem));
}

.slider-card-3 {
  width: 20vw;
}

.dots {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #302d3b1a;
  margin: 0 10px;
  cursor: pointer;
}

.dot.active {
  background: #6923f4;
}

.right-gradient-overlay {
  position: absolute;
  top: 0;
  right: 0;
  width: 80px;
  height: 100%;
  pointer-events: none;
  background: linear-gradient(to right, transparent, #f8f9fa);
  z-index: 1;
}

.left-gradient-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 80px;
  height: 100%;
  pointer-events: none;
  background: linear-gradient(to left, transparent, #f8f9fa);
  z-index: 1;
}
</style>
