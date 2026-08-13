<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-body">
            <div class="header" v-if="!show_preview">
              Select a template
              <div
                class="btn-close-wrapper"
                @click.stop="closeTemplateSelection"
              >
                <ApolloIcon icon="xmark" />
              </div>
            </div>
            <div class="container" v-if="!show_preview">
              <div class="sidebar">
                <div class="tabs">
                  <a
                    href="#"
                    :class="{ active: !selectedSuite }"
                    @click.stop="selectedSuite = null"
                    >Account Saved Templates</a
                  >
                  <a
                    href="#"
                    :class="{ active: selectedSuite === 'franchise' }"
                    @click.stop="
                      selectedSuite = 'franchise';
                      preview_html = null;
                    "
                    v-if="franchise_templates && franchise_templates.length"
                    >Franchise Templates</a
                  >
                </div>
                <div v-for="template in templates" :key="template.__id">
                  <div v-for="(t, purpose) in template" :key="t.__id">
                    <div class="purpose">{{ purpose }}</div>
                    <div
                      :class="['suite', selectedSuite === i ? 'active' : '']"
                      v-for="(i, suite) in t.suites"
                      :key="i.__id"
                      @click.stop="selectSuite(i)"
                    >
                      {{ suite }}
                    </div>
                  </div>
                </div>
              </div>
              <div
                class="second-sidebar"
                v-if="selectedSuite && selectedSuite !== 'franchise'"
              >
                <div v-for="emails in selectedSuite" :key="emails.id">
                  <div
                    :class="['email', selectedEmail === email ? 'active' : '']"
                    v-for="email in emails"
                    :key="email.id"
                    @click.stop="selectEmail(email)"
                  >
                    {{ email.name }}
                  </div>
                </div>
              </div>
              <div
                :class="[
                  'content',
                  selectedSuite &&
                  selectedSuite !== 'franchise' &&
                  selectedEmail
                    ? 'show-suite'
                    : '',
                ]"
              >
                <div
                  v-if="
                    selectedSuite &&
                    selectedSuite !== 'franchise' &&
                    selectedEmail
                  "
                >
                  <div class="subject-banner">
                    {{ selectedEmail.subject }}
                    <button
                      class="xpl-button xpl-button--primary"
                      @click.stop="chooseTemplate(selectedEmail.id, 'brandbot')"
                    >
                      Select
                    </button>
                  </div>
                  <div
                    class="preview-html"
                    v-html="preview_html"
                    v-if="preview_html"
                  ></div>
                </div>
                <div :class="['templates', 'saved']" v-if="!selectedSuite">
                  <template v-if="saved_templates.length">
                    <div
                      class="template"
                      v-for="template in saved_templates"
                      :key="template.__id"
                    >
                      <div class="template-inner saved">
                        <TemplateThumbnail
                          :src="template.preview_img_desktop"
                        />
                        <div>
                          <div class="name">{{ template.name }}</div>
                          <div class="small text-muted">
                            Last updated on
                            {{ $filters.humanDate(template.updated_at) }}
                          </div>
                        </div>
                        <div class="actions">
                          <button
                            type="button"
                            class="xpl-button xpl-button--secondary"
                            @click.stop="showPreview(template)"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            class="xpl-button xpl-button--primary"
                            @click.stop="chooseTemplate(template.id, 'saved')"
                          >
                            Select
                          </button>
                        </div>
                      </div>
                    </div>
                  </template>
                  <div class="empty" v-if="!saved_templates.length">
                    <img
                      class="illustration"
                      src="https://assets.brandbot.com/public/empty-states/saved-templates.svg"
                      alt="No Saved Templates"
                    />
                    <p>You have no saved templates.</p>
                  </div>
                </div>

                <div
                  :class="['templates', 'saved']"
                  v-if="selectedSuite === 'franchise'"
                >
                  <div
                    class="template"
                    v-for="template in franchise_templates"
                    :key="template.__id"
                  >
                    <div class="template-inner saved">
                      <TemplateThumbnail :src="template.preview_img_desktop" />
                      <div>
                        <div class="name">{{ template.name }}</div>
                        <div class="small text-muted">
                          Last updated on
                          {{ $filters.humanDate(template.updated_at) }}
                        </div>
                      </div>
                      <div class="actions">
                        <button
                          type="button"
                          class="xpl-button xpl-button--secondary"
                          @click.stop="showPreview(template)"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          class="xpl-button xpl-button--primary"
                          @click.stop="chooseTemplate(template.id, 'saved')"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <TemplatePreview v-if="show_preview" :template="template" />
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import TemplatePreview from '@/components/ScheduledItems/TemplatePreview.vue';
import TemplateThumbnail from '@/components/ui/TemplateThumbnail.vue';

export default {
  props: ['campaignItem', 'type'],
  components: {
    TemplatePreview,
    TemplateThumbnail,
  },
  data() {
    return {
      show_preview: false,
      template: null,
      group: null,
      templates: [],
      saved_templates: [],
      franchise_templates: [],
      selectedSuite: null,
      selectedEmail: null,
      preview_html: null,
    };
  },
  mounted() {
    EventBus.$on('template.preview.close', () => {
      this.show_preview = false;
      this.template = null;
    });

    EventBus.$on('template.preview.select', (templateId) => {
      this.chooseTemplate(templateId, 'saved');
    });
  },
  created() {
    this.fetchEmailTemplates();
    this.fetchSavedTemplates();
  },
  beforeUnmount() {
    EventBus.$off('template.preview.close');
    EventBus.$off('template.preview.select');
  },
  methods: {
    fetchEmailTemplates() {
      api
        .getEmailTemplates(this.type, 'auto')
        .then((response) => {
          this.templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchSavedTemplates() {
      api
        .getEmailTemplatesSaved(this.type)
        .then((response) => {
          this.saved_templates = response.templates;
          this.franchise_templates = response.franchise;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    selectSuite(suite) {
      this.selectedSuite = suite;
      this.selectEmail(suite.emails[0]);
    },
    selectEmail(email) {
      this.selectedEmail = email;
      this.preview_html = null;
      const payload = {
        type: this.type,
        // stupid bug, please solve
        payload: JSON.stringify(JSON.parse(email.body)),
      };
      api
        .getTemplatePreview(payload)
        .then((response) => {
          this.preview_html = response.html;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    showPreview(template) {
      this.show_preview = true;
      this.template = template;
    },
    closeTemplateSelection() {
      EventBus.$emit('campaign_item.template.close');
    },
    chooseTemplate(templateId, kind = 'brandbot') {
      const payload = {
        kind,
        template_email_id: templateId,
      };

      api
        .updateCampaignItem(this.campaignItem.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          EventBus.$emit('campaign_item.template.selected', response.email);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal,
.modal-content {
  height: 100vh;
  width: 100vw;
  border-radius: 0;
  background-color: #f3f7f9;
}

.modal-dialog {
  height: 100vh;
  max-width: none;
  margin: 0;
  border-radius: 0;
}

.modal-body {
  max-height: 100vh !important;
  padding: 0;
  max-height: none;
}

.header {
  width: 100vw;
  height: 3rem;
  background-color: #ffffff;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #cdd7e2;
  position: fixed;
}

.header .icon {
  font-size: 2rem;
  color: #afb7c7;
  cursor: pointer;
  margin-right: 1.5rem;
}

.container {
  max-width: none;
}

.container .sidebar {
  margin-top: 3rem;
  min-width: 15rem;
  max-width: 15rem;
  width: 15rem;
  background-color: #fff;
  padding-top: 1.5rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  position: fixed;
  left: 0;
  height: calc(100vh - 3rem);
  border-left: 1px solid var(--xpl-color-gray-400);
  overflow-y: scroll;
  padding-bottom: 2rem;
}

.container .second-sidebar {
  margin-top: 3rem;
  min-width: 15rem;
  max-width: 15rem;
  width: 15rem;
  background-color: #fff;
  padding-top: 3rem;
  position: fixed;
  left: 15rem;
  height: calc(100vh - 3rem);
  border-left: 1px solid var(--xpl-color-gray-400);
  overflow-y: scroll;
  padding-bottom: 2rem;
}

.container .content {
  padding-top: 4.5rem;
  padding-left: calc(15rem + 3rem);
}

.container .content.show-suite {
  padding-left: calc(30rem + 0.5rem);
}

.sidebar .title {
  font-size: 0.875rem;
  color: #1d364b;
  margin-bottom: 1.5rem;
}

.sidebar .types,
.sidebar .tabs {
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.sidebar .tabs a {
  display: block;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.82;
  color: rgb(46, 68, 87);
  transition: all 300ms ease-in-out;
}
.sidebar .tabs a:hover,
.sidebar .tabs a.active {
  text-decoration: none;
  color: var(--xpl-color-secondary-lm);
  background-color: var(--xpl-color-background-lm);
}

.content h1 {
  font-size: 1.625rem;
  line-height: 2rem;
  color: #1d364b;
}

form {
  margin-top: 1.5rem;
  display: inline-block;
}

.templates {
  margin-top: 2rem;
}

.templates.saved {
  width: 100%;
}

.templates.provided {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.templates .template .template-inner.saved {
  padding: 1rem;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  background-color: #ffffff;
  // box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
  border: solid 1px var(--xpl-color-gray-400);
  margin-bottom: 0.5rem;
  transition: all 150ms ease-in-out;
}

.templates .template .template-inner.provided {
  padding: 0;
  min-width: 18rem;
  max-width: 18rem;
  flex-shrink: 0;
  flex-grow: 0;
  border: solid 1px var(--xpl-color-gray-400);
  margin-bottom: 2rem;
  transition: all 150ms ease-in-out;
}

.templates .template .template-inner.provided .preview {
  width: 100%;
  height: 12.5rem;
  border: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  background-position: top center;
  background-size: cover;
  background-repeat: no-repeat;
}

.templates .template .template-inner.provided .footer {
  padding-top: 1rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-bottom: 1rem;
  border-top: solid 1px rgb(175, 188, 202);
  background-color: white;
  font-size: 0.75rem;
  color: rgb(29, 54, 75);
}

.templates .template .name {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.25rem;
  color: #1d364b;
}

.templates .template .small.text-muted {
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: #8b9bac;
}

.templates .template .actions {
  margin-left: auto;
}

.templates .template:last-child {
  margin-bottom: 0;
}

.templates .template:hover {
  cursor: pointer;
  border-color: var(--xpl-color-secondary-lm);
}

.templates .template .template-inner button {
  opacity: 0;
  transition: all 300ms ease-in-out;
}

.templates .template:hover .template-inner button {
  opacity: 1;
}

.templates .template .template-inner.saved button:first-child {
  margin-right: 0.75rem;
}

.templates .template .template-inner.provided button:first-child {
  margin-bottom: 0.75rem;
}

.purpose {
  margin-top: 1.5rem;
  text-transform: uppercase;
  font-size: 0.625rem;
  font-weight: bold;
  line-height: 2.5;
  color: rgb(139, 155, 172);
  padding-left: 0.5rem;
}

.suite {
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.82;
  color: rgb(46, 68, 87);
  transition: all 300ms ease-in-out;
}

.suite:hover,
.suite.active,
.email:hover,
.email.active {
  color: var(--xpl-color-secondary-lm);
  background-color: var(--xpl-color-background-lm);
}

.email {
  cursor: pointer;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  font-size: 0.875rem;
  color: rgb(46, 68, 87);
  transition: all 300ms ease-in-out;
}

.subject-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 6px;
  background-color: rgb(249, 250, 251);
  // box-shadow: 0 1px 3px 0 rgba(63, 63, 68, 0.12), 0 0 0 1px rgba(63, 63, 68, 0.07);
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(46, 68, 87);
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}

.empty {
  display: flex;
  align-items: center;
  flex-direction: column;
}

.illustration {
  display: block;
  margin-top: 2rem;
  margin-bottom: 1rem;
  width: 15rem;
}

.preview-html {
  display: block;
  width: 100%;
  margin-top: 2rem;
  pointer-events: none;
}
</style>
