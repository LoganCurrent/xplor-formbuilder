<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Schedule an Email
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <label>What kind of email</label>
              <div class="kinds">
                <div
                  :class="{ kind: true, active: kind === 'full' }"
                  @click="kind = 'full'"
                >
                  <div class="illustration full-design"></div>
                  Full Design
                </div>
                <div
                  :class="{ kind: true, active: kind === 'rich' }"
                  @click="kind = 'rich'"
                >
                  <div class="illustration rich-text"></div>
                  Text Only
                </div>
              </div>

              <div class="form-group">
                <label for="name">Email Name</label>
                <input
                  type="text"
                  name="name"
                  v-model="name"
                  placeholder="Email Name"
                  :class="{
                    'form-control': true,
                    'is-invalid': v$.name.$error,
                  }"
                  @input="v$.name.$touch()"
                />
                <div class="invalid-feedback" v-if="!v$.name.required">
                  A Email Name is required.
                </div>
                <div class="small text-muted">
                  This is for internal use only. This is not your subject line.
                </div>
              </div>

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
                      :class="{
                        'form-control': true,
                        'is-invalid': v$.date.$error,
                      }"
                      @input="v$.date.$touch()"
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
              type="submit"
              class="xpl-button xpl-button--primary"
              @click.stop="save"
              :disabled="!kind || v$.$error || v$.$invalid"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import flatpickr from 'flatpickr';
import { required } from '@vuelidate/validators';
import useVuelidate from '@vuelidate/core';
import { TimeSlotSelector } from '@/components/EditorTools';

export default {
  props: ['corporate'],
  components: {
    TimeSlotSelector,
  },
  setup: () => ({ v$: useVuelidate() }),
  data() {
    return {
      kind: null,
      name: '',
      date: null,
      time: {
        hour: 6,
        min: '30',
        ampm: 'AM',
      },
    };
  },
  validations: {
    name: {
      required,
    },
    date: {
      required,
    },
  },
  mounted() {
    this.$nextTick(() => {
      flatpickr('#date-picker', {
        dateFormat: 'Y-m-d',
        maxDate: '2027-01-01',
        minDate: new Date(),
        static: true,
      });
    });
  },
  methods: {
    closeModal() {
      EventBus.$emit('scheduled_modal.close');
    },
    save(event) {
      if (
        !this.name ||
        !this.date ||
        !this.time.hour ||
        !this.time.min ||
        !this.time.ampm ||
        !this.kind
      ) {
        return;
      }

      const target = event.target || event.srcElement;
      target.disabled = true;

      const payload = {
        kind: this.kind,
        name: this.name,
        date: this.date,
        time: `${this.time.hour}:${this.time.min} ${this.time.ampm}`,
        corporate_push: this.corporate,
      };

      api
        .addScheduledEmail(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });

          // eslint-disable-next-line no-undef
          analytics.track('Scheduled an Email', {
            name: payload.name,
          });

          this.$router.push(
            `/scheduled-emails/${response.scheduled_email.uuid}`
          );
        })
        .catch((err) => {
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

.kinds {
  width: 100%;
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  margin-bottom: 1.5rem;
}

.kinds .kind {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 0.75rem;
  width: 50%;
  border-radius: 6px;
  background-color: #ffffff;
  border: 1px solid #cdd7e2;
  margin-right: 1.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
  cursor: pointer;
  transition: all 150ms ease-in-out;
}

.kinds .kind:last-child {
  margin-right: 0;
}

.kinds .kind:hover,
.kinds .kind.active {
  border: 2px solid var(--xpl-color-secondary-lm);
  // box-shadow: 0 1px 0 0 rgba(100, 164, 210, 0.13);
}

.kinds .kind .illustration {
  display: inline-block;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-right: 1rem;
  transition: all 150ms ease-in-out;
}

.kinds .kind .illustration.full-design {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/full-design-default.svg');
}

.kinds .kind:hover .illustration.full-design,
.kinds .kind.active .illustration.full-design {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/full-design-hover.svg');
}

.kinds .kind .illustration.rich-text {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/rich-text-default.svg');
}

.kinds .kind:hover .illustration.rich-text,
.kinds .kind.active .illustration.rich-text {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/rich-text-hover.svg');
}

a.helper {
  font-size: 0.75rem;
  font-weight: 700;
  color: #1d364b;
  text-decoration: underline;
}

a.helper:hover {
  text-decoration: none;
}

form {
  margin-top: 0.75rem;
}
</style>
