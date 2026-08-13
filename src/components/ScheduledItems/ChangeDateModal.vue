<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Change Scheduled Date
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <div class="row">
                  <div class="col-md-4">
                    <label for="date-picker">Date</label>
                    <input
                      type="text"
                      name="date-picker"
                      id="date-picker"
                      v-model="date"
                      placeholder="Pick a date"
                      :class="{ 'form-control': true }"
                      style="height: 46px"
                    />
                  </div>
                  <div class="col-md-8">
                    <label for="time-picker">Time</label>
                    <TimeSlotSelector v-model="time" />
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click.stop="saveDate($event)"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import flatpickr from 'flatpickr';
import { TimeSlotSelector } from '../EditorTools';

export default {
  props: ['scheduledAt', 'scheduledEmailId'],
  components: {
    TimeSlotSelector,
  },
  data() {
    return {
      date: this.scheduledAt.split(' ')[0],
      time: {
        hour: null,
        min: null,
        ampm: null,
      },
    };
  },
  created() {
    const hour = Number(this.scheduledAt.split(' ')[1].split(':')[0]);
    this.time.min = this.scheduledAt.split(' ')[1].split(':')[1];
    this.time.ampm = hour > 12 ? 'PM' : 'AM';
    this.time.hour = hour > 12 ? hour - 12 : hour;

    this.$nextTick(() => {
      flatpickr('#date-picker', {
        dateFormat: 'Y-m-d',
        maxDate: '2027-01-01',
        minDate: new Date(),
      });
    });
  },
  methods: {
    closeModal() {
      EventBus.$emit('scheduled_email.change_date.close');
    },
    saveDate(event) {
      const target = event.srcElement || event.target;
      const originalInner = target.innerHTML;

      target.innerHTML = 'Loading...';
      target.disabled = true;

      const payload = {
        date: this.date,
        time: `${this.time.hour}:${this.time.min} ${this.time.ampm}`,
      };

      api
        .updateScheduledEmail(this.scheduledEmailId, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          target.innerHTML = originalInner;
          this.closeModal();
        })
        .catch((err) => {
          target.innerHTML = originalInner;
          target.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}

.form-control:disabled,
.form-control[readonly] {
  background-color: white;
}
</style>
