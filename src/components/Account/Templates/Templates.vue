<template>
  <div>
    <div class="nav-subheader">
      <div class="nav-inner">
        <div>Account Templates</div>
        <div class="nav-pills">
          <div
            :class="[tabs.media ? 'active' : '', 'pill']"
            @click="navigateTo('/account/assets')"
          >
            Media
          </div>
          <div
            :class="[tabs.saved_links ? 'active' : '', 'pill']"
            @click="navigateTo('/account/saved-links')"
          >
            Saved Links
          </div>
          <div
            :class="[tabs.pdf ? 'active' : '', 'pill']"
            @click="navigateTo('/account/saved-pdfs')"
          >
            Saved PDFs
          </div>
          <div
            :class="[tabs.templates ? 'active' : '', 'pill']"
            @click="navigateTo('/account/templates')"
          >
            Templates
          </div>
          <div
            :class="[tabs.tags ? 'active' : '', 'pill']"
            @click="navigateTo('/account/tags')"
          >
            Tags
          </div>
        </div>
      </div>
    </div>

    <div class="templates">
      <form @submit.prevent>
        <div class="input-group">
          <span class="input-group-addon">
            <ApolloIcon icon="magnifier" :size="16" />
          </span>
          <input
            type="search"
            name="query"
            v-model.trim="query"
            class="form-control"
            placeholder="Search"
          />
        </div>
      </form>
      <div
        class="template"
        v-for="t in filteredTemplates"
        :key="t.id"
        @click="
          template = t;
          show_preview = true;
        "
      >
        <TemplateThumbnail :src="t.preview_img_desktop" />
        <div>
          <div class="name">{{ t.name }}</div>
          <div class="small text-muted">
            Last updated on {{ $filters.humanDate(t.updated_at) }}
          </div>
          <div class="small text-success" v-if="t.shared">Shared</div>
        </div>
        <div class="actions">
          <div class="dropdown">
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              @click.stop="toggleDropdown(t)"
            >
              Options
            </button>
            <div
              :class="{
                'dropdown-menu': true,
                show: t.dropdown ? t.dropdown : false,
              }"
            >
              <a
                href="#"
                @click.stop="toggleShareFranchisees(t)"
                class="dropdown-item"
                v-if="
                  $store.getters.contextAccount &&
                  $store.getters.contextAccount.franchise
                "
                >{{ t.shared ? 'Unshare' : 'Share' }} with Franchisees</a
              >
              <a href="#" @click.stop="renameTemplate(t)" class="dropdown-item"
                >Rename</a
              >
              <a
                href="#"
                @click.stop="deleteTemplate(t)"
                class="dropdown-item text-danger"
                >Delete</a
              >
            </div>
          </div>
        </div>
      </div>
    </div>

    <Preview v-if="template && show_preview" :template="template" />
    <RenameTemplateModal v-if="show_rename_modal" :templateProp="template" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { navigateIfDifferent } from '@/utils/router';
import Preview from './Preview.vue';
import RenameTemplateModal from './RenameTemplateModal.vue';
import TemplateThumbnail from '@/components/ui/TemplateThumbnail.vue';

export default {
  components: {
    Preview,
    RenameTemplateModal,
    TemplateThumbnail,
  },
  data() {
    return {
      show_preview: false,
      show_rename_modal: false,
      toggle_dropdown: false,
      tabs: {
        media: false,
        saved_links: false,
        pdf: false,
        templates: true,
        tags: false,
        checkout: false,
      },
      templates: [],
      query: '',
      template: null,
    };
  },
  created() {
    this.fetchTemplates();

    EventBus.$on('templates.preview.close', () => {
      this.template = null;
      this.show_preview = false;
      this.fetchTemplates();
    });

    EventBus.$on('template.rename.close', () => {
      this.template = null;
      this.show_rename_modal = false;
    });
  },
  beforeUnmount() {
    EventBus.$off('templates.preview.close');
    EventBus.$off('template.rename.close');
  },
  computed: {
    filteredTemplates() {
      if (this.query.length) {
        return this.templates.filter(
          (t) => t.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }

      return this.templates;
    },
  },
  methods: {
    navigateTo(path) {
      navigateIfDifferent(this.$router, this.$route, path);
    },
    toggleShareFranchisees(template) {
      template.dropdown = !template.dropdown;

      const payload = {
        shared: !template.shared,
      };

      api
        .updateEmailTemplatesSaved(template.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchTemplates();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleDropdown(template) {
      const hasDropdown = Object.prototype.hasOwnProperty.call(
        template,
        'dropdown'
      );
      if (!hasDropdown) {
        this.templates = this.templates.map((t) =>
          t === template ? { ...t, dropdown: true } : t
        );
      } else {
        this.templates = this.templates.map((t) =>
          t === template ? { ...t, dropdown: !t.dropdown } : t
        );
      }
    },
    fetchTemplates() {
      api
        .getEmailTemplatesSaved('all')
        .then((response) => {
          this.templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    renameTemplate(template) {
      this.template = template;
      this.show_rename_modal = true;
      template.dropdown = !template.dropdown;
    },
    deleteTemplate(template) {
      template.dropdown = !template.dropdown;

      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this template?')) {
        return;
      }

      api
        .deleteEmailTemplatesSaved(template.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchTemplates();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.nav-inner {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.templates {
  margin-left: auto;
  margin-right: auto;
  max-width: 44.375rem;
  padding-top: 2rem;
}

.templates form {
  margin-bottom: 1.25rem;
  display: flex;
}

.templates .template {
  padding: 1rem;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  background-color: #ffffff;
  // box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
  border: solid 1px var(--xpl-color-gray-400);
  width: 100%;
  margin-bottom: 0.5rem;
  transition: all 150ms ease-in-out;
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

.templates .template button {
  opacity: 0;
  transition: all 300ms ease-in-out;
}

.templates .template:hover button {
  opacity: 1;
}

.templates .template button:first-child {
  margin-right: 0.75rem;
}

.tag {
  font-size: 0.5rem;
  line-height: 1rem;
  margin-left: 0.5rem;
  padding: 0.125rem 0.5rem;
  background-color: #f3f7f9;
  color: #1d364b;
  height: auto;
  border-radius: 6px;
  text-align: center;
  border: 1px solid #cdd7e2;
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: auto;
}
</style>
