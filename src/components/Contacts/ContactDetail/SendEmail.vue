<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Email {{ to }}
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm @submit.prevent>
              <BBFormItem>
                <label>From</label>
                <ApolloSelect
                  filterable
                  v-model="from"
                  placeholder="Select a Verified Email"
                  style="width: 100%"
                  value-key="uuid"
                  :choices="verifiedEmailChoices"
                />
              </BBFormItem>
              <BBFormItem>
                <label>Subject</label>
                <ApolloInput v-model="subject" placeholder="Subject" />
              </BBFormItem>
              <BBFormItem>
                <label>Use a Template</label>
                <ApolloSelect
                  filterable
                  v-model="template"
                  placeholder="Use a Template"
                  style="width: 100%"
                  @change="seedTemplate"
                  value-key="id"
                  :choices="templateChoices"
                />
              </BBFormItem>
              <BBFormItem>
                <label>Email</label>
                <BBRichTextEditor
                  v-model="body"
                  placeholder="Add your Email Content here..."
                  @click.stop
                />
              </BBFormItem>
            </BBForm>
          </div>
          <div class="modal-footer">
            <span></span>
            <ApolloButton
              variant="primary"
              @click="sendEmail"
              :disabled="!subject || !body || !from"
              >Send</ApolloButton
            >
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['to', 'to_id'],
  data() {
    return {
      from: '',
      subject: '',
      body: '',
      template: null,
      templates: [],
      verified_emails: [],
    };
  },
  mounted() {
    this.fillVerifiedEmails();
    this.fetchTemplates();
  },
  computed: {
    verifiedEmailChoices() {
      return this.verified_emails.map((email) => ({
        label: email.email,
        value: email,
      }));
    },
    templateChoices() {
      return this.templates.map((t) => ({
        label: t.name,
        value: t,
      }));
    },
  },
  methods: {
    seedTemplate(t) {
      this.body = t.body;
    },
    fetchTemplates() {
      api
        .getEmailTemplatesSaved('rich')
        .then((response) => {
          this.templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('contact_detail.send_email.close');
    },
    fillVerifiedEmails() {
      api
        .getVerifiedEmails()
        .then((response) => {
          this.verified_emails = response.emails;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    sendEmail() {
      if (!this.from.uuid) {
        return;
      }

      const payload = {
        verified_email_id: this.from.uuid,
        subject: this.subject,
        body: this.body,
      };

      api
        .sendOneOffEmail(this.to_id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          EventBus.$emit('contact_detail.send_email.close');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-dialog {
  max-width: 600px;
}

.modal .modal-content .modal-body {
  overflow-y: auto;
}
</style>
