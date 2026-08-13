<template>
  <div class="bb-container main-cont">
    <div class="bb-row heading">
      <div class="bb-col" style="width: 50%">
        <div class="display-medium">Your Class Schedule</div>
      </div>
      <div
        class="bb-col"
        style="
          display: flex;
          justify-content: flex-end;
          width: 33.33%;
          margin-left: 16.67%;
        "
      >
        <ApolloButton
          variant="primary"
          @click="refreshClassSchedule"
          :loading="loadingSchedule"
          :disabled="notificationToggleStatusLoading"
          >Refresh Schedule</ApolloButton
        >
      </div>
    </div>
    <div class="bb-row top-banner">
      <div class="bb-col" style="width: 100%">
        <BbCard :class="['bb-card', settings.enable ? '' : 'inactive']">
          <div class="inner">
            <span v-if="settings.enable"
              >This account will be sending automated reminders</span
            >
            <span v-if="!settings.enable"
              >This account WILL NOT be sending automated reminders</span
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeEnable"
              :loading="loadingEnable"
              :disabled="notificationToggleStatusLoading"
              v-if="settings.enable"
              >Turn Off for My Account</ApolloButton
            >
            <ApolloButton
              variant="secondary"
              size="sm"
              @click="changeEnable"
              :loading="loadingEnable"
              v-if="!settings.enable"
              :disabled="notificationToggleStatusLoading"
              >Turn On for My Account</ApolloButton
            >
          </div>
        </BbCard>
      </div>
    </div>
    <div class="schedule">
      <div>
        <a
          href="#"
          :class="[next_week ? '' : 'active']"
          @click.stop="next_week = false"
          >This Week</a
        >
        <a
          href="#"
          :class="[next_week ? 'active' : '']"
          @click.stop="next_week = true"
          >Next Week</a
        >
      </div>
      <ApolloToggle
        v-model="notificationToggleStatus"
        @input="changeAllClassesStatus"
        active-text="Exclude All Classes"
        class="notifications-switch"
        :disabled="notificationToggleStatusLoading || scheduleIsEmpty"
        :description="scheduleIsEmpty ? 'No classes on the schedule yet' : ''"
      />
    </div>
    <main class="bb-main" v-loading="notificationToggleStatusLoading">
      <div class="classes">
        <div v-for="day in filterWeek" :key="day.day">
          <div class="day">{{ $filters.humanDateMin(day.day, false) }}</div>
          <BbCard
            class="bb-card"
            v-for="classe in day.classes"
            :key="classe.id"
            v-loading="classe.loading"
          >
            <div class="bb-row">
              <div class="bb-col" style="width: 12.5%">
                <div v-if="classe.active" class="sending-active">
                  <ApolloIcon icon="circle-caret-right" />
                  Virtual
                </div>
                <div v-if="!classe.active" class="sending-inactive">
                  <ApolloIcon icon="adjust-contrast-2" />
                  Exclude
                </div>
                <div
                  class="text-center"
                  style="margin-top: 1rem"
                  data-testid="class-switch"
                >
                  <ApolloToggle
                    @input="changeStatusClass(classe)"
                    v-model="classe.active"
                    :active-value="1"
                    :inactive-value="0"
                    :disabled="notificationToggleStatusLoading"
                  />
                </div>
              </div>
              <div class="bb-col" style="width: 70.83%">
                <div class="bb-row">
                  <div class="class-name">{{ classe.class_name }}</div>
                </div>
                <div class="bb-row">
                  <div class="bb-col" style="width: 33.33%">
                    <div class="instructor">
                      <ApolloIcon icon="circle-user" />
                      {{ classe.instructor_first_name }}
                      {{ classe.instructor_last_name }}
                    </div>
                    <div class="start-time">
                      <ApolloIcon icon="clock" />
                      {{ $filters.humanTime(classe.start_time) }}
                    </div>
                    <div class="location" v-if="classe.location_name">
                      <ApolloIcon icon="pin-1" />
                      {{ classe.location_name }}
                    </div>
                  </div>
                  <div class="bb-col" style="width: 41.67%">
                    <div
                      :class="[
                        'zoom-link',
                        classe.virtual_link ? 'active' : 'inactive',
                      ]"
                    >
                      <ApolloIcon icon="video" />
                      <span v-if="classe.virtual_link">{{
                        classe.virtual_link
                      }}</span>
                      <span v-if="!classe.virtual_link">No Virtual Link</span>
                    </div>
                    <div
                      :class="[
                        'playlist-link',
                        classe.playlist_link ? 'active' : 'inactive',
                      ]"
                    >
                      <ApolloIcon icon="music-playlist-2" />
                      <span v-if="classe.playlist_link">{{
                        classe.playlist_link
                      }}</span>
                      <span v-if="!classe.playlist_link"
                        >No Playlist Link (Optional)</span
                      >
                    </div>
                  </div>
                </div>
              </div>
              <div class="bb-col" style="width: 16.67%">
                <ApolloButton
                  variant="secondary"
                  size="sm"
                  class="pull-right"
                  @click="viewClass(classe.uuid)"
                  >View</ApolloButton
                >
              </div>
            </div>
          </BbCard>
        </div>
      </div>
    </main>
  </div>
</template>
<script>
import moment from 'moment';
import {
  getClassSchedule,
  refreshSchedule,
  updateClassRemindersSettings,
  getClassReminderSettings,
  updateClassDetail,
} from '@/api';

export default {
  data() {
    return {
      loadingEnable: false,
      loadingSchedule: false,
      next_week: false,
      allNotificationsOff: null,
      notificationToggleStatus: null,
      notificationToggleStatusLoading: false,
      schedule: [],
      settings: {
        enable: false,
      },
    };
  },
  created() {
    this.fetchClassSchedule();
    this.fetchClassReminderSettings();
    this.updateAllClassesStatus();
  },
  watch: {
    schedule() {
      this.updateAllClassesStatus();
    },
  },
  computed: {
    scheduleIsEmpty() {
      // `schedule` starts as [] and is only populated once fetchClassSchedule
      // resolves. Gate on the loading state so the disabled toggle and
      // "No classes on the schedule yet" helper text never flash for accounts
      // whose schedule is still being fetched -- only treat the schedule as
      // empty once the fetch has actually completed with zero classes.
      if (this.loadingSchedule) {
        return false;
      }
      return (
        this.schedule.map((dayOfClasses) => dayOfClasses.classes).flat()
          .length === 0
      );
    },
    filterWeek() {
      if (this.next_week) {
        return this.nextWeek;
      }
      return this.thisWeek;
    },
    thisWeek() {
      const now = moment.tz(this.$store.getters.currentTimezone);
      const schedule = this.schedule.filter((s) =>
        moment
          .tz(s.day, this.$store.getters.currentTimezone)
          .isSame(now, 'week')
      );
      return schedule;
    },
    nextWeek() {
      const nextWeek = moment
        .tz(this.$store.getters.currentTimezone)
        .add(1, 'weeks');
      return this.schedule.filter((s) =>
        moment
          .tz(s.day, this.$store.getters.currentTimezone)
          .isSame(nextWeek, 'week')
      );
    },
  },
  methods: {
    updateAllClassesStatus() {
      const classList = this.schedule
        .map((dayOfClasses) => dayOfClasses.classes)
        .flat();
      const onCount = classList.filter((c) => !!c.active).length;

      this.notificationToggleStatus = onCount === 0;
    },
    async changeAllClassesStatus(newToggleValue) {
      // Use the event value directly since v-model update may be asynchronous
      const toggleValue = newToggleValue ?? this.notificationToggleStatus;
      const activeStatus = toggleValue ? 0 : 1;
      const payload = { active: activeStatus };
      const classList = this.schedule
        .map((dayOfClasses) => dayOfClasses.classes)
        .flat();
      // With no classes on the schedule, updateAllClassesStatus() pins this
      // toggle ON, so a user click flips it OFF and would otherwise fire a
      // banner that contradicts the selected state. There is nothing to update
      // yet, so short-circuit before any banner or API call.
      if (classList.length === 0) {
        return;
      }
      this.notificationToggleStatusLoading = true;
      try {
        for (const clazz of classList) {
          //eslint-disable-line
          await updateClassDetail(clazz.uuid, payload); //eslint-disable-line
        }
        await this.fetchClassSchedule();
        if (activeStatus === 1) {
          this.$message({
            type: 'success',
            message: 'Success: Include All Classes',
          });
        } else {
          this.$message({
            type: 'success',
            message: 'Success: Exclude All Classes',
          });
        }
      } catch (error) {
        this.$message({ type: 'error', message: error });
      } finally {
        this.notificationToggleStatusLoading = false;
      }
    },
    async changeStatusClass(classe) {
      const { uuid } = classe;
      this.schedule = this.schedule.map((day) => ({
        ...day,
        classes: day.classes.map((c) =>
          c.uuid === uuid ? { ...c, loading: true } : c
        ),
      }));
      const payload = {
        active: classe.active,
      };
      try {
        const response = await updateClassDetail(classe.uuid, payload);
        this.schedule = this.schedule.map((day) => ({
          ...day,
          classes: day.classes.map((c) =>
            c.uuid === uuid ? { ...c, loading: false } : c
          ),
        }));
        this.$message({ type: 'success', message: response });
        this.updateAllClassesStatus();
      } catch (err) {
        this.schedule = this.schedule.map((day) => ({
          ...day,
          classes: day.classes.map((c) =>
            c.uuid === uuid ? { ...c, loading: false } : c
          ),
        }));
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchClassReminderSettings() {
      try {
        const response = await getClassReminderSettings();
        this.settings = response.settings;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    changeEnable() {
      this.loadingEnable = true;
      const payload = {
        enable: !this.settings.enable,
      };
      updateClassRemindersSettings(payload)
        .then((response) => {
          this.loadingEnable = false;
          this.$message({ type: 'success', message: response });
          this.fetchClassReminderSettings();
        })
        .catch((err) => {
          this.loadingEnable = false;
          this.$message({ type: 'error', message: err });
        });
    },
    async fetchClassSchedule() {
      this.loadingSchedule = true;
      try {
        const response = await getClassSchedule();
        this.loadingSchedule = false;
        this.schedule = response.schedule;
      } catch (err) {
        this.loadingSchedule = false;
        this.$message({ type: 'error', message: err });
      }
    },
    refreshClassSchedule() {
      this.loadingSchedule = true;
      refreshSchedule()
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.fetchClassSchedule();
        })
        .catch((err) => {
          this.loadingSchedule = false;
          this.$message({ type: 'error', message: err });
        });
    },
    viewClass(classUuid) {
      this.$router.push(`/apps/class-reminders/${classUuid}`);
    },
  },
};
</script>
<style lang="scss" scoped>
.top-banner {
  margin-top: 2rem;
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

.schedule {
  display: flex;
  margin-top: 2rem;
  justify-content: space-between;
}

.schedule a {
  font-size: 0.875rem;
  color: #5e7082;
  transition: all 150ms ease-in-out;
}

.schedule a:first-child {
  margin-right: 1rem;
}

.schedule a.active,
.schedule a:hover {
  font-weight: bold;
  color: #6923f4;
  padding-bottom: 1rem;
  border-bottom: 4px solid #6923f4;
  text-decoration: none;
}

.classes {
  margin-top: 3rem;
}

.classes .bb-card {
  margin-top: 0.75rem;
}

.day {
  margin-top: 2rem;
  margin-bottom: 2rem;
  font-size: 1rem;
  font-weight: 700;
}

.class-name {
  font-size: 1.25rem;
  line-height: 1.4;
  letter-spacing: 0.15px;
  color: #172333;
  margin-bottom: 10px;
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

.bb-card .sending-active {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #6923f4;
  font-size: 0.875rem;
  font-weight: bold;
}

.bb-card .sending-inactive {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #d62929;
  font-size: 0.875rem;
  font-weight: bold;
}

.bb-card .zoom-link {
  font-size: 0.875rem;
  display: flex;
  align-items: center;
}
.bb-card .zoom-link.active {
  color: #17202c;
}
.bb-card .zoom-link.inactive {
  color: #ff931f;
}

.bb-card .playlist-link {
  font-size: 0.875rem;
  display: flex;
  align-items: center;
}
.bb-card .playlist-link.active {
  color: #17202c;
}
.bb-card .playlist-link.inactive {
  color: #a6b2bf;
}
.main-cont {
  display: block;
}
.notifications-switch {
  ::v-deep span {
    color: #5e7082;
  }
}
</style>
