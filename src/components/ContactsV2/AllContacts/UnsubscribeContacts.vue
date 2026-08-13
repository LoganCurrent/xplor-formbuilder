<template>
  <div class="add-contacts">
    <a href="#" class="go-back" @click.prevent="allContacts">
      <ApolloIcon icon="chevron-left" /> All Contacts
    </a>
    <h2>Manually unsubscribe contacts</h2>
    <p>
      Unsubscribing a contact will make sure that the contact does not receive
      any emails from marketing automation.
    </p>

    <div class="inner">
      <div class="section">
        <h3>Unsubscribe in bulk from CSV</h3>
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
            </form>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              :disabled="!state.file || state.isUploading"
              @click="uploadCsv"
            >
              {{ state.isUploading ? 'Uploading...' : 'Upload CSV' }}
            </button>
          </div>
        </div>
      </div>

      <div class="section">
        <h3>Unsubscribe a single contact</h3>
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
            </form>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="unsubContact"
              :disabled="v$.$invalid || isLoading"
            >
              Unsubscribe Contact
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, inject } from 'vue';
import { useRouter } from '@/utils/vue3-upgrade';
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
  file: null,
  isUploading: false,
  one_off: {
    email: '',
  },
});

const rules = {
  one_off: {
    email: { required, email },
  },
};

const v$ = useVuelidate(rules, state);

const allContacts = async () => {
  router.push({ name: 'contacts' });
};

const handleFileUpload = (event) => {
  const files = event.target.files;
  if (!files.length) return;

  state.file = files[0];
  fileName.value = files[0].name;
};

const unsubContact = async () => {
  const isFormValid = await v$.value.$validate();
  if (!isFormValid) return;

  isLoading.value = true;
  try {
    await api.unsubContact({ ...state.one_off });

    // Reset form after successful addition
    state.one_off.email = '';
    v$.value.$reset();
    addToast({
      variant: 'success',
      caption: 'Contact unsubscribed successfully!',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'unsubscribe-single-contact',
      },
    });
    addToast({
      variant: 'warning',
      caption: err?.message || 'Failed to unsubscribe contact',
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
    await api.uploadUnsubscribes(formData);

    state.file = null;
    fileName.value = '';
    // Reset file input to allow uploading the same file again
    if (csvFileInputRef.value) {
      csvFileInputRef.value.value = '';
    }
    addToast({
      variant: 'success',
      caption: 'Contacts unsubscribed from CSV file successfully!',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'unsubscribe-csv',
      },
    });
    const data = err.response?.data;
    const errorMsg =
      data?.errors?.csv_file?.[0] ||
      data?.message ||
      err?.message ||
      'Failed to unsubscribe contacts from CSV file';
    const isEmailColumnMissingError =
      typeof errorMsg === 'string' && errorMsg.includes('column named "Email"');
    addToast({
      ...(isEmailColumnMissingError && {
        title: 'Unable to find valid headers',
      }),
      variant: 'warning',
      caption: errorMsg,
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
