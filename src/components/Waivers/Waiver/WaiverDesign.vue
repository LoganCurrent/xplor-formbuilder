<template>
  <div>
    <div class="display-medium" style="margin-bottom: 2rem">Waiver Design</div>
    <BbCard class="bb-card" v-loading="loading">
      <BBForm @submit.prevent>
        <BBFormItem v-if="editVanity">
          <label>Choose the URL for your Hosted Waiver</label>
          <ApolloInput
            placeholder="example"
            v-model="settings.vanity"
            :pre="`${baseURL}/${form.subdomain}/waivers/`"
            post=".html"
            @input="validateVanity"
            :error="vanityErrorMessage"
          />
        </BBFormItem>
        <BBFormItem v-if="!editVanity">
          <label>URL for your Hosted Waiver</label>
          <div class="bb-expand-first-child">
            <ApolloInput v-model="currentUrl" readonly />
            <ApolloButton
              variant="primary"
              @click="copyVanity"
              :disabled="form.deleted_at"
              >Copy</ApolloButton
            >
          </div>
        </BBFormItem>
        <BBFormItem v-if="editVanity">
          <ApolloButton
            variant="primary"
            @click.stop="saveVanity"
            :disabled="form.deleted_at || vanityErrorMessage"
            >Save</ApolloButton
          >
        </BBFormItem>
        <BBFormItem v-if="!editVanity">
          <ApolloButton
            data-test-waiver-url-edit
            variant="primary"
            @click.stop="confirmEditVanity"
            :disabled="isLocked || form.deleted_at"
            >Edit Waiver URL</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard
      v-if="settings.template.id"
      class="main bb-card"
      :body-style="{ padding: '0px' }"
    >
      <div class="header v2__heading">
        <div>Preview</div>
        <ApolloButton
          data-test-waiver-design-edit
          size="sm"
          @click.stop="editDesign"
          :disabled="isLocked || form.deleted_at"
          >Edit Design</ApolloButton
        >
      </div>
      <div class="preview">
        <iframe
          data-test-template-preview
          id="iframe-small"
          src=""
          class="preview-rendering"
          height="100vh"
        ></iframe>
      </div>
    </BbCard>
    <WaiverDesignEdit v-if="edit" :form="form" :template="currentTemplate" />
  </div>
</template>
<script>
import { updateForm, getTemplatesForm, getTemplateFormPreview } from '@/api';
import EventBus from '@/event-bus';
import WaiverDesignEdit from './WaiverDesignEdit.vue';

export default {
  props: ['form'],
  components: {
    WaiverDesignEdit,
  },
  data() {
    return {
      loading: false,
      edit: false,
      editVanity: false,
      currentUrl: `${process.env.VUE_APP_FORMS_BASE_URL}/${this.form.settings.subdomain}/waivers/${this.form.settings.vanity}.html`,
      baseURL: process.env.VUE_APP_FORMS_BASE_URL,
      settings: {
        vanity: null,
        template: {
          id: 1,
          btn_color: 'var(--xpl-color-secondary-lm)',
          btn_text: 'Submit',
        },
      },
      isLocked: this.form.access === 'READ_ONLY',
      vanityErrorMessage: undefined,
    };
  },
  created() {
    if (this.form.settings) {
      const settings = this.form.settings;
      if (settings.vanity) {
        this.settings.vanity = settings.vanity;
        this.settings.template = settings.template;
      }
    }
    this.fetchTemplates();
    this.fetchPreview();
  },
  mounted() {
    EventBus.$on('close_edit', () => {
      this.edit = false;
      this.fetchPreview();
    });
  },
  beforeUnmount() {
    EventBus.$off('close_edit');
  },
  computed: {
    currentTemplate() {
      if (this.settings.template.id) {
        return this.templates.filter(
          (t) => t.id === this.settings.template.id
        )[0];
      }

      return null;
    },
  },
  methods: {
    validateVanity(value) {
      if (!value) {
        this.vanityErrorMessage =
          'A valid url is required for your Hosted Waiver.';
        return;
      }

      if (!value.match(/^[0-9a-zA-Z-_]+$/)) {
        this.vanityErrorMessage =
          'Only alphanumeric characters, "-" and "_" are allowed.';
        return;
      }

      this.vanityErrorMessage = undefined;
    },
    confirmEditVanity() {
      this.$confirm(
        'Are you sure you want to change the URL of this Form? The previous one will no longer be valid.'
      ).then(() => {
        this.editVanity = true;
      });
    },
    copyVanity() {
      this.$copyText(this.currentUrl)
        .then(() => {
          this.$message({ type: 'success', message: 'Copied!' });
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message: 'We were unable to copy the URL.',
          });
        });
    },
    editDesign() {
      this.edit = !this.edit;
    },
    saveVanity() {
      if (this.vanityErrorMessage) {
        return;
      }

      this.loading = true;
      updateForm(this.form.id, { vanity: this.settings.vanity })
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.editVanity = false;
          this.currentUrl = `${process.env.VUE_APP_FORMS_BASE_URL}/${this.form.settings.subdomain}/waivers/${this.settings.vanity}.html`;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchTemplates() {
      getTemplatesForm()
        .then((response) => {
          this.templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPreview() {
      const payload = {
        form_uuid: this.form.uuid,
        template_id: this.settings.template.id,
      };
      getTemplateFormPreview(payload)
        .then((response) => {
          this.$nextTick(() => {
            const modifiedResponse = response.html.replaceAll(
              'https://assets.brandbot.com/forms',
              `${process.env.VUE_APP_FORMS_BASE_URL}/assets`
            );
            const iframe = document.getElementById('iframe-small');
            iframe?.contentWindow.document.open();
            iframe?.contentWindow.document.write(modifiedResponse);
            iframe?.contentWindow.document.close();
          });
        })
        .catch((err) => {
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

.templates {
  margin-top: 1.5rem;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  flex-flow: row wrap;
}

.templates .template {
  flex: 0 0 25%;
  // box-shadow: 0 2px 4px 0 rgba(217, 231, 240, 0.31);
  border: solid 1px var(--xpl-color-gray-400);
  background-color: #ffffff;
  height: 15rem;
  transition: all 150ms ease-in-out;
  margin-right: 0.5rem;
  margin-bottom: 0.5rem;
}

.templates .template {
  margin-top: 0;
}

.templates .template:last-child {
  margin-right: 0;
}

.templates .template:hover,
.templates .template.active {
  cursor: pointer;
  border-color: var(--xpl-color-secondary-lm);
}

.bb-card.main + .bb-card.main {
  margin-top: 1rem;
}

.bb-card .header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid rgba(217, 231, 240, 1);
}

.bb-card .preview {
  padding: 1rem;
}

.bb-card .bottom {
  font-size: 0.75rem;
  border-top: 1px solid rgba(217, 231, 240, 1);
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
}

.bb-card .image {
  width: 100%;
  height: 11rem;
  display: block;
  background-position: 50% 0;
  background-repeat: no-repeat;
  background-size: cover;
}

.preview-rendering * {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.preview-rendering {
  width: 100%;
  max-width: 100%;
  margin-right: auto;
  margin-left: auto;
  transition: all 300ms ease-in-out;
  /*pointer-events: none !important;*/
}

iframe.preview-rendering {
  display: block;
  margin-left: auto;
  margin-right: auto;
  border: none;
  width: 100%;
  height: auto;
  overflow: hidden;
  height: 40rem;
}

iframe.preview-rendering.mobile {
  max-width: 320px;
}
</style>
