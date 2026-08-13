<template>
  <div class="campaign-name-container">
    <div data-test-name-cont class="name">
      <div
        data-test-name-container
        @mouseover="hover_edit = true"
        @mouseleave="hover_edit = false"
      >
        <span
          data-test-name-input
          autocomplete="off"
          :class="{ 'edit-border': show_campaign_name_save_btn }"
          style="cursor: default"
          :contenteditable="show_campaign_name_save_btn"
          ref="campaignName"
          >{{ campaign.name }}</span
        >
        <ApolloIcon
          data-test-edit-icon
          icon="pen-2"
          :class="[
            !show_campaign_name_save_btn && !campaignIsArchived && hover_edit
              ? 'edit-pencil-icon'
              : 'edit-pencil-icon pencil-visibility',
          ]"
          @click.prevent="editIconClick"
        />
      </div>
      <span
        data-test-status-pill-live
        class="pill pill-success"
        v-if="
          campaign.turned_on_at && !campaign.paused_at && !campaignIsArchived
        "
        >Live</span
      >
      <span
        data-test-status-pill-paused
        class="pill pill-secondary"
        v-if="
          !campaign.turned_on_at && campaign.paused_at && !campaignIsArchived
        "
        >Paused</span
      >
      <span
        data-test-status-pill-archived
        class="pill pill-secondary"
        style="bottom: 0px !important; cursor: default"
        v-if="campaignIsArchived"
        >Archived</span
      >
    </div>
    <div
      data-test-no-description
      class="no-description"
      v-click-away="onClickOutside"
      v-if="!campaign.description && !show_campaign_name_save_btn"
    >
      Add Description
    </div>
    <div
      data-test-description
      v-if="campaign.description && !show_campaign_name_save_btn"
      v-html="campaign.description"
      class="edit-border-description-inactive"
      style="cursor: default"
    ></div>
    <form
      data-test-description-form
      v-click-away="onClickOutside"
      method="post"
      class="campaign-description-edit-form"
      v-if="show_campaign_name_save_btn"
      @submit.prevent
    >
      <div
        data-test-description-input-cont
        :class="[
          focus_description
            ? 'edit-border-tiny tiny-focus'
            : 'edit-border-tiny',
        ]"
      >
        <div
          data-test-description-input
          class="editor-style"
          @click.prevent="focusDescription()"
          ref="description"
          @input="value = $event"
        ></div>
        <div
          data-test-description-character-count
          @click.prevent="focusDescription()"
          class="word-count-text"
        >
          Character count:
          <span
            :style="!description_valid ? 'color: red; font-weight: bold;' : ''"
            >{{ description_count }}</span
          >
          / 280
        </div>
      </div>
      <div
        data-test-button-cont
        v-if="show_campaign_name_save_btn"
        class="campaign-name-save-btn-container"
      >
        <button
          data-test-button-save
          style="margin-right: 6px"
          class="xpl-button xpl-button--primary small-save"
          @click.prevent="editNameAndDescription"
          :disabled="!description_valid"
        >
          Save
        </button>
        <button
          data-test-button-cancel
          type="button"
          class="xpl-button xpl-button--secondary"
          @click.stop="cancelChanges"
        >
          Cancel
        </button>
      </div>
    </form>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
// eslint-disable-next-line
import tinymce from 'tinymce';
import 'tinymce/themes/modern';
import 'tinymce/plugins/link';
import 'tinymce/plugins/autoresize';
import 'tinymce/plugins/textcolor';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/lists';

export default {
  props: ['campaignProp'],
  data() {
    return {
      campaign: this.campaignProp,
      show_campaign_name_save_btn: false,
      description: '',
      description_valid: true,
      description_count: 0,
      focus_description: false,
      hover_edit: false,
    };
  },
  methods: {
    editIconClick() {
      if (this.campaignIsArchived) {
        return;
      }
      this.show_campaign_name_save_btn = true;
      this.loadEditor();
    },
    test() {
      this.description = 'ham ham ham';
    },
    loadEditor() {
      this.$nextTick(() => {
        this.trimTags();

        this.initTinyMCE();
      });
    },
    async editNameAndDescription() {
      // this.trimTags();
      this.$refs.campaignName.innerHTML =
        this.$refs.campaignName.textContent.trim();
      this.campaign.name = this.$refs.campaignName.textContent;
      this.campaign.description = this.description;

      const payload = {
        name: this.campaign.name,
        description: this.campaign.description,
      };

      try {
        const response = await api.updateCampaign(this.campaign.id, payload);
        this.$message({ type: 'success', message: response.message });
        EventBus.$emit('campaign.description.update');
        this.$refs.campaignName.blur();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.show_campaign_name_save_btn = false;
      return false;
    },
    initTinyMCE() {
      window.tinymce.init({
        menubar: false,
        toolbar: 'bold italic link ',
        inline: true,
        fontsize_formats: '',
        target: this.$refs.description,
        browser_spellcheck: true,
        branding: false,
        theme: 'modern',
        skin_url: '/static/skins/lightgray',
        plugins: ['link', 'autoresize', 'textcolor', 'paste', 'lists'],
        autoresize_bottom_margin: 8,
        paste_as_text: true,
        statusbar: false,
        min_height: 1000,
        init_instance_callback: (editor) => {
          editor.on('focus', () => {
            const panel = window.document.getElementById(
              editor.theme.panel._id
            );
            panel?.classList.add('campaign-description');
          });
          editor.on('KeyUp', () => {
            this.description = editor.getContent();
          });
          editor.on('Change', () => {
            this.description = editor.getContent();
          });
          this.description = this.campaign.description;
          editor.setContent(this.description || '');
        },
      });
    },
    trimTags() {
      if (this.description != null) {
        this.description = this.description.replaceAll('<p>', '');
        this.description = this.description.replaceAll('</p>', '');
      }
    },
    onClickOutside() {
      this.focus_description = false;
    },
    focusDescription() {
      this.focus_description = true;
      this.$refs.description?.focus();
    },
    cancelChanges() {
      window.tinyMCE.activeEditor.bodyElement.innerHTML =
        window.tinyMCE.activeEditor.startContent;
      this.$refs.campaignName.textContent = this.campaign.name;
      this.show_campaign_name_save_btn = false;
    },
  },
  watch: {
    description() {
      if (window.tinymce.activeEditor) {
        if (this.description === null || this.description === '') {
          this.description_count = 0;
        } else {
          const ele =
            window.tinymce.activeEditor.targetElm?.innerText ||
            window.tinymce.activeEditor.targetElm?.textContent;
          this.description_count = ele.length;
          this.description_valid = ele.length > 280 ? false : true;
        }
      }
    },
  },
  computed: {
    campaignIsArchived() {
      if (this.campaignProp?.is_archived === 1) {
        return true;
      }
      return false;
    },
  },
};
</script>
<style lang="scss" scoped>
.pill {
  padding-right: 0.75rem;
  padding-left: 0.75rem;
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  border-radius: 5px;
  border: none;
  height: 20px;
  min-width: 3.25rem;
  font-size: 0.75rem;
  letter-spacing: 0.2px;
  color: #ffffff;
  text-transform: uppercase;
  position: relative;
}

.pill.pill-success {
  background-image: linear-gradient(to right, #49e295, #5ef6bc);
}
.pill.pill-secondary {
  color: black;
  background-color: #d8d8d8;
  text-overflow: normal;
  white-space: normal;
}
.name .pill {
  margin-left: 0.875rem;
}

// s
.campaign-name-container {
  max-width: 100%;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  margin-top: 8px;
}

.edit-pencil-icon {
  cursor: pointer;
  margin-left: 6px;
  position: relative;
  bottom: 5px;
}
.edit-border {
  outline: none !important;
  border-radius: 6px;
  border: solid 1px #e1e2e8 !important;
  padding: 8px;
  // margin-bottom: 0px;
  font-style: normal;
  font-weight: 600;
  font-size: 20px;
  line-height: 28px;
  cursor: text !important;

  &:focus {
    border: 1px solid #6923f4 !important;
  }
}

.campaign-description {
  border: 1px solid #e1e2e8 !important;
  height: 40px;
  width: 500px;
  padding: 8px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0em;
  text-align: left;
  color: #272431;
  border-radius: 3px;
}

.campaign-name-save-btn-container {
  margin-top: 20px;
}
.edit-border-description {
  outline: none !important;
  border-radius: 3px;
  border: 1px solid #e1e2e8 !important;
  padding: 8px;
  margin-bottom: 5px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
}
.edit-border-description-inactive {
  outline: none !important;
  border-radius: 3px;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  cursor: default !important;

  &:focus {
    border: 1px solid #6923f4 !important;
  }
}

.sync-lock-cont {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #e4e6eb;
  margin: 10px 0;
}
.sync-lock-text {
  color: #272431;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
}
.campaign-description-edit-form {
  padding: 0 !important;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

.edit-border-tiny {
  margin-top: 12px;
  border: solid 1px #e1e2e8 !important;
  border-radius: 6px;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  &:focus {
    border: 1px solid #6923f4 !important;
  }
}

.mce-edit-focus {
  outline: none;
}
.tiny-focus {
  border: 1px solid #6923f4 !important;
}

.no-description {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: #8b9bac;
  cursor: default;
}

.word-count-text {
  padding: 8px;
  text-align: right;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0em;
  color: #272431;
}

.left-side-bar {
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  padding: 10px;
}
.side-bar-item {
  padding: 10px 98px 10px 10px;

  &:hover {
    cursor: pointer;
  }
}
.item-active {
  background: #f4f2ff;
}
.inner-left-side-bar {
  flex-grow: 1;
}

.height-fix {
  height: 100vh;
}
.editor-style {
  font-weight: 400;
  font-size: 14px;
  padding: 4px 8px;
}
.name {
  display: flex;
}
.pencil-visibility {
  color: transparent;
  cursor: default;
}
</style>
