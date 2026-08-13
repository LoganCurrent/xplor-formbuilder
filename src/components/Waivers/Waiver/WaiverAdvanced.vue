<template>
  <div>
    <div data-test-header class="display-medium" style="margin-bottom: 2rem">
      Waiver Advanced Options: Mariana Tek
    </div>
    <BbCard class="bb-card">
      <div class="display-small" style="margin-bottom: 1rem">
        Link this waiver to a Mariana Tek Waiver
      </div>
      <BBForm>
        <BBFormItem>
          <label v-if="allowedAccessToWaiver"
            >Do you want to create a new waiver in Mariana Tek or link an
            existing one?</label
          >
          <label v-if="!allowedAccessToWaiver"
            >Do you want to link an existing one?</label
          >
          <div>
            <ApolloChoicelist
              link-waiver-to-mt-radio
              v-model="marianatek.waiver_type"
              name="marianatek_waiver_type"
              :disabled="isFormDisabled"
              :choices="waiverTypeChoices"
            />
          </div>
        </BBFormItem>
        <div class="options" v-if="marianatek.waiver_type === 'new'">
          <BBFormItem>
            <label>Name of this Waiver in Mariana Tek</label>
            <ApolloInput
              v-model="marianatek.name"
              placeholder="Waiver Name"
              :disabled="form.deleted_at"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloCheckbox
              v-model="marianatek.is_required"
              label="Make this waiver required"
              :disabled="form.deleted_at"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click="createWaiver"
              :loading="MTLoading"
              :disabled="!marianatek.name || form.deleted_at"
              >Create and Link</ApolloButton
            >
          </BBFormItem>
        </div>
        <div class="options" v-if="marianatek.waiver_type === 'existing'">
          <BBFormItem>
            <label>Name of this Waiver in Mariana Tek</label>
            <ApolloSelect
              v-model="marianatek.waiver_id"
              placeholder="Mariana Tek Waiver"
              style="width: 100%"
              :disabled="form.deleted_at"
              :choices="waiverChoices"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click="linkWaiver"
              :loading="MTLoading"
              v-if="marianatek.waiver_id && !marianatek.linked"
              :disabled="!marianatek.waiver_id || form.deleted_at"
              >Link</ApolloButton
            >
            <ApolloButton
              variant="primary"
              @click="unlinkWaiver"
              :loading="MTLoading"
              v-if="marianatek.waiver_id && marianatek.linked"
              :disabled="!marianatek.waiver_id || form.deleted_at"
              >Unlink</ApolloButton
            >
          </BBFormItem>
        </div>
      </BBForm>
    </BbCard>

    <BbCard class="bb-card" v-loading="redirectLoading">
      <div class="display-small" style="margin-bottom: 1rem">Redirection</div>
      <BBForm>
        <BBFormItem>
          <label
            >Do you want to send a customer to another page after they complete
            the Waiver?</label
          >
          <div>
            <ApolloChoicelist
              v-model="redirect.active"
              name="redirect_active"
              :disabled="isFormDisabled"
              :choices="[
                { label: 'Yes, redirect them', value: true },
                { label: 'No, do not send them to another page', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="redirect.active">
          <div class="options">
            <label>Redirect them to</label>
            <ApolloSelect
              v-model="redirect.type"
              placeholder="Redirect To"
              style="width: 100%"
              :disabled="isFormDisabled"
              :choices="redirectTypeChoices"
            />
            <div v-if="redirect.type === 'url'">
              <label>What is the URL of the webpage?</label>
              <ApolloInput
                v-model="redirect.url"
                placeholder="URL"
                :disabled="isFormDisabled"
              />
            </div>
            <div style="margin-top: 2rem" v-if="redirect.type === 'pdf'">
              <div class="bb-row">
                <div class="bb-col" style="width: 50%">
                  <label>Upload your PDF File below</label>
                  <ApolloInputFile
                    accept="application/pdf"
                    :http-request="uploadFile"
                    :disabled="isFormDisabled"
                  >
                    <ApolloButton size="sm" variant="primary"
                      >Upload</ApolloButton
                    >
                  </ApolloInputFile>
                </div>
                <div class="bb-col" style="width: 50%">
                  <label>Select an existing PDF</label>
                  <ApolloSelect
                    v-model="redirect.url"
                    placeholder="PDF File"
                    style="width: 100%"
                    :disabled="isFormDisabled"
                    :choices="savedPdfChoices"
                  />
                </div>
              </div>
            </div>
          </div>
        </BBFormItem>
        <BBFormItem v-if="!redirect.active">
          <div class="options">
            <label>What message would you like to show?</label>
            <ApolloInput
              v-model="redirect.message"
              placeholder="You have successfully completed this form!"
              :disabled="isFormDisabled"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="saveRedirect"
            :disabled="isFormDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard class="bb-card" v-loading="notificationLoading">
      <div class="display-small" style="margin-bottom: 1rem">Notifications</div>
      <BBForm>
        <BBFormItem>
          <label
            >Send a notification to the email(s) below every time a contact
            fills out this waiver</label
          >
          <ApolloInput
            v-model="notification.email"
            placeholder="email1@domain.com, email2@domain.com"
            :disabled="isFormDisabled"
          />
          <div class="small text-muted">
            Separate multiple emails using commas.
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="saveNotification"
            :disabled="isFormDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import {
  updateForm,
  uploadAssetImage,
  getSavedPdfs,
  getMTWaivers,
  createMTWaiver,
  linkMTWaiver,
  unlinkMTWaiver,
} from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['form'],
  data() {
    return {
      MTLoading: false,
      saved_pdfs: [],
      notificationLoading: false,
      notification: {
        active: true,
        email: '',
      },
      redirectLoading: false,
      redirect: {
        active: false,
        message: 'You have successfully completed your form!',
        url: null,
        type: 'url',
      },
      marianatek: {
        waiver_type: null,
        name: this.form.name,
        waiver_id: null,
        is_required: false,
        waivers: [],
        linked: false,
      },
      sync: {
        active: true,
      },
      autoEmail: false,
      isLocked: this.form.access === 'READ_ONLY',
    };
  },
  created() {
    this.fetchPDFs();
    this.fetchMTWaivers();

    const settings = this.form.settings;
    Object.keys(settings).forEach((k) => {
      if (k === 'sync') {
        Object.keys(settings[k]).forEach((s) => {
          this.sync = { ...this.sync, [s]: settings[k][s] };
        });
      }
      if (k === 'redirect') {
        Object.keys(settings[k]).forEach((s) => {
          this.redirect = { ...this.redirect, [s]: settings[k][s] };
        });
        if (this.redirect.url && !settings[k].type) {
          this.redirect = {
            ...this.redirect,
            type: this.redirect.url.endsWith('.pdf') ? 'pdf' : 'url',
          };
        }
      }
      if (k === 'notification') {
        Object.keys(settings[k]).forEach((s) => {
          this.notification = {
            ...this.notification,
            [s]: settings[k][s],
          };
        });
      }
    });
  },
  computed: {
    allowedAccessToWaiver() {
      if (this.$store.getters.contextAccount.is_child) {
        return false;
      }
      return true;
    },
    isFormDisabled() {
      return this.isLocked || Boolean(this.form.deleted_at);
    },
    waiverTypeChoices() {
      const choices = [];
      if (this.allowedAccessToWaiver) {
        choices.push({ label: 'Create a new one', value: 'new' });
      }
      choices.push({ label: 'Link an existing one', value: 'existing' });
      return choices;
    },
    waiverChoices() {
      return this.marianatek.waivers.map((waiver) => ({
        label: `${waiver.name} (${waiver.is_required ? 'Required' : 'Not Required'})`,
        value: waiver.id,
      }));
    },
    redirectTypeChoices() {
      return [
        { label: 'URL', value: 'url' },
        { label: 'PDF File', value: 'pdf' },
      ];
    },
    savedPdfChoices() {
      return this.saved_pdfs.map((item) => ({
        label: item.name,
        value: item.url,
      }));
    },
  },
  methods: {
    fetchMTWaivers() {
      getMTWaivers(this.form.uuid)
        .then((response) => {
          this.marianatek.waivers = response.waivers;
          this.marianatek.waiver_id = response.linked_waiver;

          if (response.linked_waiver) {
            this.marianatek.waiver_type = 'existing';
            this.marianatek.linked = true;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPDFs() {
      getSavedPdfs()
        .then((response) => {
          this.saved_pdfs = response.pdfs;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    linkWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        waiver_id: this.marianatek.waiver_id,
      };
      linkMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.MTLoading = false;
          this.marianatek.linked = true;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    unlinkWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        unlink: true,
      };
      unlinkMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.MTLoading = false;
          this.marianatek.linked = false;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    createWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        name: this.marianatek.name,
        is_required: this.marianatek.is_required,
        type: this.marianatek.waiver_type,
      };
      createMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.MTLoading = false;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    uploadFile(payload) {
      const formData = new FormData();
      formData.append('pdf_file', payload.file, payload.file.name);
      formData.append('type', 'pdf');

      uploadAssetImage(formData)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.redirect.url = response.url;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveRedirect() {
      this.redirectLoading = true;
      const payload = {
        settings: {
          redirect: {
            active: this.redirect.active,
            url: this.redirect.url,
            message: this.redirect.message,
          },
        },
      };

      updateForm(this.form.id, payload)
        .then((response) => {
          this.redirectLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.redirectLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    saveNotification() {
      this.notificationLoading = true;
      const payload = {
        settings: {
          notification: {
            active: this.notification.active,
            email: this.notification.email,
          },
        },
      };

      updateForm(this.form.id, payload)
        .then((response) => {
          this.notificationLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.notificationLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}
.sub-text {
  color: var(--lightmode-Text-Subdued, #6a6d7d);
  font-size: 12px;
  font-weight: 500;
  line-height: var(--size-100, 16px);
}
</style>
