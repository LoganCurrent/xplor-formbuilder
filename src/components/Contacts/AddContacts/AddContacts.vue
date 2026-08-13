<template>
  <transition name="fade">
    <div class="add-contacts">
      <a href="#" class="go-back" @click="AllContacts"
        ><ApolloIcon icon="chevron-left" /> All Contacts</a
      >
      <h2>Manually add and import contacts to your account</h2>
      <div class="inner">
        <div class="section">
          <h3>Upload from .CSV</h3>
          <div class="card">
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
                  <label for="csv_file">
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
                    I understand that importing contacts may affect my billing
                    plan
                  </label>
                </div>
              </form>
              <p class="tiny-text">
                Duplicate addresses will be removed. If you upload a contact
                that already exists in your account,
                {{ $store.getters.brandName }} will update that account; if that
                contact is unsubscribed, they will be subscribed. By uploading
                you are agreeing that you have consent to email all of the
                imported contacts.
              </p>
              <button
                type="button"
                class="xpl-button xpl-button--primary"
                :disabled="!check || !file"
                @click="upload"
              >
                Upload CSV
              </button>
            </div>
          </div>
        </div>
        <div class="section">
          <h3>Add a single contact</h3>
          <div class="card">
            <div class="card-body flex">
              <form @submit.prevent>
                <div class="form-group">
                  <label for="email">Email Address</label>
                  <input
                    type="text"
                    id="email"
                    name="email"
                    v-model="one_off.email"
                    :class="{
                      'form-control': true,
                      'is-invalid': v$.one_off.email.$error,
                    }"
                    placeholder="Email"
                    @input="v$.one_off.email.$touch()"
                  />
                  <div class="invalid-feedback" v-if="!v$.one_off.email.email">
                    A valid email is required.
                  </div>
                </div>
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
              </form>
              <button
                type="button"
                class="xpl-button xpl-button--primary"
                @click="addContact"
                :disabled="v$.$error || v$.$invalid"
              >
                Add Contact
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { required, email } from '@vuelidate/validators';
import useVuelidate from '@vuelidate/core';

export default {
  setup: () => ({ v$: useVuelidate() }),
  data() {
    return {
      check: false,
      file: null,
      one_off: {
        email: '',
        first_name: '',
        last_name: '',
      },
    };
  },
  validations: {
    one_off: {
      email: {
        required,
        email,
      },
    },
  },
  methods: {
    AllContacts() {
      EventBus.$emit('contacts.all_contacts');
    },
    addContact() {
      if (!this.one_off.email) {
        this.$message({
          type: 'error',
          message: 'We need an email to be able to add this contact.',
        });
        return;
      }

      const payload = {
        email: this.one_off.email,
        first_name: this.one_off.first_name,
        last_name: this.one_off.last_name,
      };

      api
        .addContact(payload)
        .then((response) => {
          this.$message({
            type: response.toast_type ?? 'success',
            message: response.message,
          });
          if (response.toast_type !== 'warning') {
            EventBus.$emit('contacts.segments.refresh');
            this.AllContacts();
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fileUpload(event) {
      const target = event.target || event.srcElement;
      if (!target.files.length) {
        return;
      }

      const file = target.files[0];

      this.$refs.csv_file_name.innerHTML = file.name;
      this.file = file;
    },
    upload(event) {
      const target = event.target || event.srcElement;
      const formData = new FormData();
      formData.append('csv_file', this.file, this.file.name);

      target.disabled = true;

      api
        .uploadContacts(formData)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.file = null;
          this.check = false;
          target.disabled = false;
          EventBus.$emit('contacts.segments.refresh');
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
.add-contacts {
  margin-top: 2rem;
}

h2,
p {
  margin-top: 0.5rem;
}

p {
  max-width: 34rem;
}

p.tiny-text {
  font-size: 0.625rem;
  margin-bottom: 2rem;
}

.inner {
  margin-top: 2rem;
}

.section {
  margin-bottom: 2rem;
}

.card {
  // box-shadow: 0 1px 1px 0 rgba(205, 215, 226, 0.35);
}

.card-body.flex form {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.form-group {
  flex: 1;
  margin-right: 1rem;
}

.form-group:last-child {
  margin-right: 0;
}
</style>
