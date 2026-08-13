<template>
  <div class="add-contacts">
    <a href="#" class="go-back" @click.prevent="allContacts">
      <ApolloIcon icon="chevron-left" /> All Contacts
    </a>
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
                  ref="csvFileInputRef"
                  @change="handleFileUpload"
                />
                <label for="csv_file">
                  <span>{{ fileName }}</span>
                  Browse Files
                </label>
              </div>
              <div class="form-check">
                <label class="form-check-label" for="check">
                  <input
                    type="checkbox"
                    name="check"
                    id="check"
                    v-model="state.check"
                    class="form-check-input"
                  />
                  I understand that importing contacts may affect my billing
                  plan
                </label>
              </div>
            </form>
            <p class="tiny-text">
              Duplicate addresses will be removed. If you upload a contact that
              already exists in your account,
              {{ brandName }} will update that account; if that contact is
              unsubscribed, they will be subscribed. By uploading you are
              agreeing that you have consent to email all of the imported
              contacts.
            </p>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              :disabled="!state.check || !state.file || state.isUploading"
              @click="uploadCsv"
            >
              {{ state.isUploading ? 'Uploading...' : 'Upload CSV' }}
            </button>
          </div>
        </div>
      </div>

      <div class="section">
        <h3>Add a single contact</h3>
        <div class="card">
          <div class="card-body flex">
            <form @submit.prevent v-loading="isLoading">
              <div class="form-group">
                <label for="email">Email Address</label>
                <input
                  type="text"
                  id="email"
                  v-model="state.one_off.email"
                  :class="{
                    'form-control': true,
                    'is-invalid': v$.one_off.email.$error,
                  }"
                  placeholder="Email"
                  @blur="v$.one_off.email.$touch()"
                />
                <div class="invalid-feedback" v-if="v$.one_off.email.$error">
                  <span v-if="v$.one_off.email.required.$invalid"
                    >Email is required.</span
                  >
                  <span v-else-if="v$.one_off.email.email.$invalid"
                    >A valid email is required.</span
                  >
                </div>
              </div>
              <div class="form-group">
                <label for="first_name">First Name</label>
                <input
                  type="text"
                  id="first_name"
                  v-model="state.one_off.first_name"
                  class="form-control"
                  placeholder="First Name"
                />
              </div>
              <div class="form-group">
                <label for="last_name">Last Name</label>
                <input
                  type="text"
                  id="last_name"
                  v-model="state.one_off.last_name"
                  class="form-control"
                  placeholder="Last Name"
                />
              </div>
            </form>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="addContact"
              :disabled="v$.$invalid || isLoading"
            >
              Add Contact
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, inject } from 'vue';
import { useRouter } from '@/utils/vue3-upgrade';
import store from '@/store';
import useVuelidate from '@vuelidate/core';
import { required, email } from '@vuelidate/validators';
import * as api from '@/api';
import { captureException } from '@sentry/vue';
const { addToast } = inject('toastService');

const router = useRouter();
const fileName = ref('');
const csvFileInputRef = ref(null);
const isLoading = ref(false);

const state = reactive({
  check: false,
  file: null,
  isUploading: false,
  one_off: {
    email: '',
    first_name: '',
    last_name: '',
  },
});

const rules = {
  one_off: {
    email: { required, email },
  },
};

const v$ = useVuelidate(rules, state);

const brandName = computed(() => store.getters.brandName);

const allContacts = async () => {
  router.push({ name: 'contacts' });
};

const handleFileUpload = (event) => {
  const files = event.target.files;
  if (!files.length) return;

  state.file = files[0];
  fileName.value = files[0].name;
};

const addContact = async () => {
  const isFormValid = await v$.value.$validate();
  if (!isFormValid) return;

  isLoading.value = true;
  try {
    await api.addContact({ ...state.one_off });

    // Reset form after successful addition
    state.one_off.email = '';
    state.one_off.first_name = '';
    state.one_off.last_name = '';
    v$.value.$reset();
    addToast({
      variant: 'success',
      caption: 'Contact added successfully!',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'add-single-contact',
      },
    });
    addToast({
      variant: 'warning',
      title: err,
      caption: 'Failed to add contact',
    });
  } finally {
    isLoading.value = false;
  }
};

const uploadCsv = async () => {
  if (!state.file) return;

  state.isUploading = true;
  const formData = new FormData();
  formData.append('csv_file', state.file, state.file.name);

  try {
    await api.uploadContacts(formData);

    state.file = null;
    state.check = false;
    fileName.value = '';
    // Reset file input to allow uploading the same file again
    if (csvFileInputRef.value) {
      csvFileInputRef.value.value = '';
    }
    addToast({
      variant: 'success',
      caption: 'CSV uploaded successfully!',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'import-csv',
      },
    });
    addToast({
      variant: 'warning',
      title: err,
      caption: 'Failed to upload CSV',
    });
  } finally {
    state.isUploading = false;
  }
};
</script>

<style lang="scss" scoped>
.add-contacts {
  padding: 2.5rem 2rem;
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
.card-body.flex form {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.form-group {
  flex: 1;
  margin-right: 1rem;
  &:last-child {
    margin-right: 0;
  }
}
.is-invalid {
  border-color: #dc3545;
}
.invalid-feedback {
  color: #dc3545;
  font-size: 0.8rem;
  margin-top: 0.25rem;
}
</style>
