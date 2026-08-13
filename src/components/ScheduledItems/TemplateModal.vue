<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Create a Template
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <ApolloRadio
                  name="template_save"
                  label="Create a new template"
                  description="Create a brand new template to use for future emails"
                  value="new"
                  :checked="create_new"
                  @change="setTemplateMode($event)"
                />
                <div class="form-group" v-if="create_new">
                  <label for="new_name">Name this Template</label>
                  <input
                    type="text"
                    id="new_name"
                    v-model.trim="name"
                    class="form-control"
                  />
                </div>
              </div>

              <div class="form-group">
                <ApolloRadio
                  name="template_save"
                  label="Save over an existing template"
                  description="Replace an old template with a new updated version"
                  value="replace"
                  :checked="existing"
                  @change="setTemplateMode($event)"
                />
                <div class="form-group" v-if="existing">
                  <label>Existing Template to Replace</label>
                  <ApolloFilterableSelect
                    v-model="existing_template"
                    :choices="templateChoices"
                    placeholder="Select an existing template"
                    value-key="id"
                  />
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="saveTemplate"
            >
              {{ create_new ? 'Create' : 'Replace' }}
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

export default {
  props: ['emailId', 'email'],
  data() {
    return {
      create_new: true,
      existing: false,
      name: '',
      existing_template: null,
      templates: [],
    };
  },
  computed: {
    templateChoices() {
      return this.templates.map((t) => ({ label: t.name, value: t }));
    },
  },
  created() {
    api
      .getEmailTemplatesSaved(this.email.type)
      .then((response) => {
        this.templates = response.templates;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  methods: {
    setTemplateMode(mode) {
      this.create_new = mode === 'new';
      this.existing = mode === 'replace';
    },
    saveTemplate() {
      let payload;
      if (this.create_new) {
        payload = {
          action: 'template',
          email_id: this.emailId,
          name: this.name,
        };

        api
          .newEmailTemplate(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.name = '';
            this.existing_template = '';
            this.closeModal();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }

      if (this.existing) {
        payload = {
          email_id: this.emailId,
        };

        api
          .updateEmailTemplatesSaved(this.existing_template.id, payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.name = '';
            this.existing_template = '';
            this.closeModal();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    closeModal() {
      EventBus.$emit('scheduled_email.template.close');
    },
  },
};
</script>
<style lang="scss" scoped>
.form-group {
  padding: 1rem;
  background-color: #f3f7f9;
}

.form-group label {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25rem;
  color: #1d364b;
  margin-bottom: 0.25rem;
}

.label {
  cursor: pointer;
}

.small.text-muted {
  margin-bottom: 1.5rem;
}
</style>
