<template>
  <transition name="fade">
    <div
      class="modal show add-contact-modal"
      style="display: block"
      @click="closeModal"
    >
      <div class="modal-dialog" @click.stop>
        <div class="modal-content">
          <div class="modal-body">
            <h2>Add Contacts</h2>
            <div class="inner">
              <div class="section">
                <h3>Add a Single Contact</h3>
                <div class="card-body">
                  <form @submit.prevent class="add-contact-modal__form">
                    <div class="form-fields">
                      <div class="form-group">
                        <label for="first_name">First Name</label>
                        <input
                          type="text"
                          id="first_name"
                          name="first_name"
                          v-model="one_off.first_name"
                          class="form-control"
                          placeholder="First Name"
                        />
                      </div>
                      <div class="form-group">
                        <label for="last_name">Last Name</label>
                        <input
                          type="text"
                          id="last_name"
                          name="last_name"
                          v-model="one_off.last_name"
                          class="form-control"
                          placeholder="Last Name"
                        />
                      </div>
                      <div class="form-group">
                        <label for="email">Email</label>
                        <input
                          type="text"
                          id="email"
                          name="email"
                          v-model="one_off.email"
                          class="form-control"
                          placeholder="Email"
                        />
                      </div>
                      <div class="form-group">
                        <label for="mobile_phone">Phone Number</label>
                        <input
                          type="text"
                          id="mobile_phone"
                          name="mobile_phone"
                          v-model="one_off.mobile_phone"
                          class="form-control"
                          placeholder="Phone Number"
                        />
                      </div>
                    </div>
                    <div class="form-group">
                      <div class="backdate-condition">
                        <label class="backdate-condition" for="id">
                          <XplCheckbox v-model="one_off.set_joined_at" />
                          <div class="backdate-desc">
                            <span class="ml-2 mb-0">Set custom entry date</span>
                            <span class="small text-muted ml-2"
                              >Select an entry date in the past for this
                              automation</span
                            >
                          </div>
                        </label>
                      </div>
                      <div
                        v-if="one_off.set_joined_at"
                        class="mt-4 ml-4 backdate-select"
                      >
                        <label for="date-picker" class="mb-0"
                          >Select a date in the past</label
                        >
                        <ApolloInputDate
                          id="date-picker"
                          v-model="one_off.joined_at"
                          placeholder="Pick a date"
                          :max="new Date()"
                          :picker-options="pickerOptions"
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </div>
              <div>
                <h3 class="or-separator">OR</h3>
              </div>
              <div class="section">
                <h3>Add Contacts in Bulk with .csv File</h3>
                <div class="card-body">
                  <form @submit.prevent>
                    <label>Select CSV</label>
                    <div class="form-group">
                      <input
                        type="file"
                        accept="text/csv,text/plain"
                        id="csv_file"
                        name="csv_file"
                        class="input-file"
                        @change="fileUpload($event)"
                      />
                      <label class="add-contact-modal__csv" for="csv_file">
                        <span ref="csv_file_name"></span>
                        Browse Files
                      </label>
                    </div>
                    <div class="form-check">
                      <label class="form-check-label" for="check">
                        <input
                          type="checkbox"
                          name="check"
                          id="check"
                          v-model="check"
                          class="form-check-input"
                        />
                        I understand that importing contacts may affect my
                        billing plan
                      </label>
                    </div>
                  </form>
                </div>
              </div>
              <div class="buttons">
                <ApolloButton variant="secondary" @click="closeModal">
                  Close
                </ApolloButton>
                <ApolloButton
                  data-testid="add-contact-btn"
                  @click="onSubmit"
                  ref="addContact"
                  :loading="loading"
                  :disabled="!(file && check) && !this.isEmailValid()"
                >
                  Add Contacts
                </ApolloButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import { markRaw, toRaw } from 'vue';
import * as api from '@/api';
import EventBus from '@/event-bus';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';

export default {
  props: ['uuid'],
  components: {
    XplCheckbox,
  },
  data() {
    return {
      campaign: null,
      check: false,
      file: null,
      loading: false,
      one_off: {
        email: '',
        first_name: '',
        last_name: '',
        mobile_phone: '',
        set_joined_at: false,
        joined_at: '',
      },
      campaign_contact_list: null,
      contact_lists: [],
      pickerOptions: {
        disabledDate(time) {
          return time.getTime() > Date.now(); // Disable future dates
        },
      },
    };
  },
  mounted() {
    api
      .getCampaign(this.$props.uuid)
      .then((response) => {
        this.campaign = response.campaign;
      })
      .catch(() => {
        this.$message({
          type: 'error',
          message: 'Error fetching campaign data.',
        });
      });

    api
      .getContactLists()
      .then((response) => {
        this.contact_lists = response.contact_lists;
      })
      .catch(() => {
        this.$message({
          type: 'error',
          message: 'Error fetching contact lists.',
        });
      });
  },
  methods: {
    isEmailValid() {
      const emailRegex = /^[\w.+-]+@[a-zA-Z\d.-]+\.[a-zA-Z]{2,}$/;

      return emailRegex.test(this.one_off.email);
    },
    fileUpload(event) {
      const target = event.target || event.srcElement;
      if (!target.files.length) {
        return;
      }

      const file = target.files[0];

      this.$refs.csv_file_name.innerHTML = file.name;
      this.file = markRaw(file);
    },
    upload() {},
    isVisible(contactList) {
      if (
        contactList.name.startsWith('cait-realtime-test') &&
        !this.$store.getters.isStaff
      ) {
        return false;
      }
      return true;
    },
    closeModal() {
      EventBus.$emit('add_contact_modal.close');
    },
    formatDate(date) {
      const parsed = new Date(date);
      const now = new Date();

      return new Date(
        parsed.getUTCFullYear(),
        parsed.getUTCMonth(),
        parsed.getUTCDate(),
        now.getHours(),
        now.getMinutes(),
        now.getSeconds()
      ).toISOString();
    },
    async onSubmit() {
      this.loading = true;

      if (this.file && this.check) {
        const formData = new FormData();
        const file = toRaw(this.file);
        formData.append('csv_file', file, file.name || 'contacts.csv');
        formData.append('campaign_id', this.campaign.id);

        await api
          .uploadContactsCampaign(formData)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.file = null;
            this.check = false;
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }

      if (this.one_off.email) {
        const payload = {
          campaign_id: this.campaign.id,
          email: this.one_off.email,
          first_name: this.one_off.first_name,
          last_name: this.one_off.last_name,
          mobile_phone: this.one_off.mobile_phone,
          joined_at: this.one_off.set_joined_at
            ? this.formatDate(this.one_off.joined_at)
            : null,
        };

        await api
          .addContactCampaign(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.one_off.email = '';
            this.one_off.first_name = '';
            this.one_off.last_name = '';
            this.one_off.mobile_phone = '';
            this.one_off.joined_at = '';
            this.one_off.set_joined_at = false;
            EventBus.$emit('campaign.change.stat_values');
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }

      this.loading = false;
      this.closeModal();
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_new_main.scss';

h2,
p {
  margin-top: 0.5rem;
  color: black;
}

h2 {
  margin-bottom: 3rem;
  font-weight: 600;
}

h3,
label:not(.add-contact-modal__csv) {
  color: black;
  font-size: 0.9rem;
  font-weight: 500;
}

h3 {
  font-size: 1rem;
}

label.form-check-label {
  font-weight: 700;
}

.add-contact-modal .modal-body {
  padding: 1.5rem 2rem;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: visible;
}

.modal-dialog {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content {
  min-height: 80vh;
  min-width: 80vw;
  overflow-y: scroll;
}

.add-contact-modal__form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.add-contact-modal .buttons {
  width: 100%;
  display: flex;
  justify-content: flex-end;
}

.or-separator {
  margin: 20px 0;
}

.section {
  border: 1px solid #0000001a;
  padding: 1rem;

  h3 {
    font-weight: 500;
  }
}

.buttons {
  padding: 1.5rem;
  width: 100%;
  display: flex;
  justify-content: flex-end;

  .xpl-button--primary:not(.is-disabled):hover {
    color: white;
  }
}

.card-body {
  padding: 1rem 0;
}

.form-fields {
  display: flex;
  gap: 20px;
}

.backdate-condition {
  display: flex;
  align-items: flex-start;
}

.backdate-desc {
  display: flex;
  flex-direction: column;
}

.backdate-select {
  width: 18rem;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
</style>
