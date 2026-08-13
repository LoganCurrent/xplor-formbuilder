<template>
  <div>
    <div class="tabs">
      <a
        href="#"
        :class="{ active: sidebar_tabs.build }"
        @click.prevent="toggleSidebarTab('build')"
        >Build</a
      >
      <a
        href="#"
        :class="{ active: sidebar_tabs.style }"
        @click.prevent="toggleSidebarTab('style')"
        >Style</a
      >
    </div>
    <div data-test-build-tab class="build_tab" v-show="sidebar_tabs.build">
      <textarea ref="content"></textarea>
      <div class="banner">Available Personalizations</div>
      <div data-test-personalizations class="personalizations-container">
        <div
          class="personalizations"
          v-if="contextAccount.active_vendors.indexOf('pike13') > -1"
        >
          <div class="personalization">
            First Name
            <a
              href="#"
              @click.prevent="copyPersonalization('first_name', 'there')"
              >Copy</a
            >
          </div>
          <div class="personalization">
            Last Name
            <a
              href="#"
              @click.prevent="copyPersonalization('last_name', 'there')"
              >Copy</a
            >
          </div>
          <template v-if="contextAccount.franchise || contextAccount.family">
            <div
              class="personalization"
              v-for="merge_tag in contextAccount.merge_tags"
              :key="merge_tag.id"
            >
              {{ merge_tag.label }}
              <a
                href="#"
                @click.prevent="copyPersonalization(merge_tag.identifier, null)"
                >Copy</a
              >
            </div>
          </template>
        </div>
        <div
          class="personalizations"
          v-if="contextAccount.active_vendors.indexOf('pike13') === -1"
        >
          <div class="personalization">
            First Name
            <a
              href="#"
              @click.prevent="copyPersonalization('first_name', 'there')"
              >Copy</a
            >
          </div>
          <div class="personalization">
            Last Name
            <a
              href="#"
              @click.prevent="copyPersonalization('last_name', 'there')"
              >Copy</a
            >
          </div>
          <div
            v-if="!$store.getters.isUIAVendor"
            class="personalization"
            data-test-last-instructor
          >
            Last Instructor
            <a href="#" @click.prevent="copyPersonalization('last_instructor')"
              >Copy</a
            >
          </div>
          <div
            v-if="!$store.getters.isUIAVendor"
            class="personalization"
            data-test-last-visit-date
          >
            Last visit date (e.g. May 7th)
            <a href="#" @click.prevent="copyPersonalization('last_visit_at')"
              >Copy</a
            >
          </div>
          <div
            class="personalization"
            v-if="
              contextAccount.active_vendors &&
              contextAccount.active_vendors.indexOf('pike13') > -1
            "
            data-test-last-visit-date
          >
            Next Future Visit (e.g. Monday, June 8th)
            <a
              href="#"
              @click.prevent="
                copyPersonalization('direct_future_reservation', 'soon')
              "
              >Copy</a
            >
          </div>
          <template
            v-if="
              contextAccount.franchise ||
              contextAccount.family ||
              $store.getters.isUIAVendor
            "
          >
            <div
              class="personalization"
              v-for="merge_tag in contextAccount.merge_tags"
              :key="merge_tag.id"
            >
              {{ merge_tag.label }}
              <a
                href="#"
                @click.prevent="copyPersonalization(merge_tag.identifier, null)"
                >Copy</a
              >
            </div>
          </template>
        </div>
      </div>
    </div>
    <div class="style_tab" v-show="sidebar_tabs.style">
      <div class="banner">Text Styling</div>
      <form @submit.prevent>
        <div class="form-group" v-if="!contextAccount.brand_restriction">
          <label>Font Family</label>
          <FontFamilySelector v-model="font_family" @input="toggleFontFamily" />
        </div>

        <div class="group" v-if="!contextAccount.brand_restriction">
          <div class="form-group">
            <label>Font Size</label>
            <FontSizeSelector
              v-model="currentElement.attributes['font-size']"
              @input="attributeEdited"
            />
          </div>
          <div class="form-group">
            <label>Line Height</label>
            <input
              type="number"
              v-model.number="currentElement.attributes['line-height']"
              name="line_height"
              :class="{
                'form-control': true,
                'is-invalid':
                  v$.currentElement.attributes['line-height'].$invalid,
              }"
              min="1"
              @input="attributeEdited"
              @blur="v$.currentElement.attributes['line-height'].$touch()"
            />
          </div>
          <div class="form-group">
            <label>Letter Spacing</label>
            <LetterSpacingSelector
              v-model="currentElement.attributes['letter-spacing']"
              @input="attributeEdited"
            />
          </div>
        </div>

        <div class="form-group">
          <label>Alignment</label>
          <div class="alignments">
            <div
              :class="{
                alignment: true,
                selected: currentElement.attributes.align === 'left',
              }"
              @click="
                currentElement.attributes.align = 'left';
                attributeEdited();
              "
            >
              <ApolloIcon icon="text-align-left-2" :size="20" />
            </div>
            <div
              :class="{
                alignment: true,
                selected: currentElement.attributes.align === 'center',
              }"
              @click="
                currentElement.attributes.align = 'center';
                attributeEdited();
              "
            >
              <ApolloIcon icon="text-align-center-2" :size="20" />
            </div>
            <div
              :class="{
                alignment: true,
                selected: currentElement.attributes.align === 'right',
              }"
              @click="
                currentElement.attributes.align = 'right';
                attributeEdited();
              "
            >
              <ApolloIcon icon="text-align-right-2" :size="20" />
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Font Style</label>
          <div class="styles">
            <div
              :class="{
                style: true,
                selected:
                  currentElement.attributes['font-weight'] === 'bold' ||
                  currentElement.attributes['font-weight'] === 800,
              }"
              @click="toggleFontWeight('bold')"
            >
              <ApolloIcon icon="text-bold" :size="20" />
            </div>
            <div
              :class="{ style: true, selected: italic }"
              @click="toggleFontStyle"
            >
              <ApolloIcon icon="text-italic" :size="20" />
            </div>
          </div>
          <div
            v-if="
              font_family?.extra_bold &&
              (currentElement.attributes['font-weight'] === 'bold' ||
                currentElement.attributes['font-weight'] === 800)
            "
            style="margin-top: 4px"
          >
            <ApolloCheckbox
              :checked="currentElement.attributes['font-weight'] === 800"
              @change="() => toggleFontWeight(800)"
            >
              Extra Bold
            </ApolloCheckbox>
          </div>
        </div>

        <ApolloInputColor
          v-if="!contextAccount.brand_restriction"
          v-model="font_color.hex"
          @change="($event) => fontColorEdited({ hex: $event })"
          label="Font Color"
        />
      </form>

      <div class="banner">Container Styling</div>

      <form @submit.prevent>
        <div class="group">
          <div class="form-group">
            <label>Spacing Top</label>
            <input
              type="number"
              ref="spacing_top"
              :class="{
                'form-control': true,
                'is-invalid': $refs.spacing_top && !$refs.spacing_top.value,
              }"
              min="0"
              @input="spacingTopEdited($event.target.value)"
              @blur="v$.currentElement.attributes['padding-top'].$touch()"
            />
          </div>

          <div class="form-group">
            <label>Spacing Bottom</label>
            <input
              type="number"
              ref="spacing_bottom"
              :class="{
                'form-control': true,
                'is-invalid':
                  $refs.spacing_bottom && !$refs.spacing_bottom.value,
              }"
              min="0"
              @input="spacingBottomEdited($event.target.value)"
              @blur="v$.currentElement.attributes['padding-bottom'].$touch()"
            />
          </div>
        </div>

        <div class="form-group">
          <label>Horizontal Spacing</label>
          <input
            type="number"
            ref="horizontal_spacing"
            :class="{
              'form-control': true,
              'is-invalid':
                $refs.horizontal_spacing && !$refs.horizontal_spacing.value,
            }"
            min="0"
            @input="horizontalSpacingEdited($event.target.value)"
            @blur="v$.currentElement.attributes['padding-left'].$touch()"
          />
        </div>

        <ApolloInputColor
          v-if="!contextAccount.brand_restriction"
          v-model="background_color.hex"
          @change="($event) => backgroundColorEdited({ hex: $event })"
          label="Background Color"
        />
      </form>
    </div>

    <div class="footer" data-footer>
      <button
        data-test-save-button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="saveAndCloseBlock"
      >
        Save and close
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
// eslint-disable-next-line
import tinymce from 'tinymce/tinymce';
import _ from 'lodash';
import { required } from '@vuelidate/validators';
import 'tinymce/themes/modern';
import 'tinymce/plugins/link';
import 'tinymce/plugins/autoresize';
import 'tinymce/plugins/textcolor';
import 'tinymce/plugins/colorpicker';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/advlist';
import 'tinymce/plugins/lists';
import useVuelidate from '@vuelidate/core';
import {
  FontFamilySelector,
  LetterSpacingSelector,
  FontSizeSelector,
} from '@/components/EditorTools';
import Fonts from '@/values/fonts';

export default {
  props: ['currentElementProp'],
  components: {
    FontFamilySelector,
    LetterSpacingSelector,
    FontSizeSelector,
  },
  computed: {
    currentElement() {
      return this.currentElementProp;
    },
    // URL-aware context account (BTQ2-151 / T85): follow the tab's URL account
    // via contextAccount so vendor gating, merge-tag and brand-restriction reads
    // resolve from the URL account when multiAccountEnabled is on.
    contextAccount() {
      return this.$store.getters.contextAccount;
    },
  },
  setup: () => ({ v$: useVuelidate() }),
  data() {
    return {
      font_color: {
        hex: this.currentElementProp.attributes.color,
      },
      background_color: {
        hex: this.currentElementProp.attributes['background-color'],
      },
      font_family: this.currentElementProp.attributes['font-family'],
      sidebar_tabs: {
        build: true,
        style: false,
      },
      available_fonts: Fonts,
      italic: false,
    };
  },
  validations: {
    font_family: {
      required,
    },
    currentElement: {
      attributes: {
        'font-size': {
          required,
        },
        'line-height': {
          required,
        },
        'letter-spacing': {
          required,
        },
        'padding-top': {
          required,
        },
        'padding-bottom': {
          required,
        },
        'padding-left': {
          required,
        },
      },
    },
    font_color: {
      hex: {
        required,
      },
    },
  },
  created() {
    if (this.currentElement.attributes['font-style'] === 'italic') {
      this.italic = true;
    }
  },
  mounted() {
    this.initTinyMCE();

    this.font_family = this.available_fonts.filter(
      (f) => f.value === this.currentElement.attributes['font-family']
    )[0];
    this.font_color.hex = this.currentElement.attributes.color;
    this.background_color.hex =
      this.currentElement.attributes['container-background-color'];
    if (this.$refs.spacing_top) {
      this.$refs.spacing_top.value = this.currentElement.attributes[
        'padding-top'
      ]
        ? this.currentElement.attributes['padding-top'].replace('px', '')
        : null;
    }
    if (this.$refs.spacing_bottom) {
      this.$refs.spacing_bottom.value = this.currentElement.attributes[
        'padding-bottom'
      ]
        ? this.currentElement.attributes['padding-bottom'].replace('px', '')
        : null;
    }
    if (this.$refs.horizontal_spacing) {
      this.$refs.horizontal_spacing.value = this.currentElement.attributes[
        'padding-left'
      ]
        ? this.currentElement.attributes['padding-left'].replace('px', '')
        : null;
    }
  },
  beforeUnmount() {
    window.tinymce.EditorManager.execCommand(
      'mceRemoveEditor',
      true,
      this.$refs.content
    );
  },
  watch: {
    currentElement(newVal) {
      // Refresh content of TinyMCE if element has changed entirely.
      window.tinymce.activeEditor.setContent(this.currentElement.content);

      // Some values need to be updates manually because they are computed
      this.font_family = this.available_fonts.filter(
        (f) => f.value === newVal.attributes['font-family']
      )[0];
      this.currentElement.attributes['font-weight'] =
        newVal.attributes['font-weight'];
      this.currentElement.attributes['font-style'] =
        newVal.attributes['font-style'];
      this.font_color.hex = newVal.attributes.color;
      this.background_color.hex =
        newVal.attributes['container-background-color'];

      if (
        this.$refs.spacing_top &&
        this.$refs.spacing_bottom &&
        this.$refs.horizontal_spacing
      ) {
        this.$refs.spacing_top.value = newVal.attributes['padding-top']
          ? newVal.attributes['padding-top'].replace('px', '')
          : null;
        this.$refs.spacing_bottom.value = newVal.attributes['padding-bottom']
          ? newVal.attributes['padding-bottom'].replace('px', '')
          : null;
        this.$refs.horizontal_spacing.value = newVal.attributes['padding-left']
          ? newVal.attributes['padding-left'].replace('px', '')
          : null;
      }
    },
  },
  methods: {
    copyPersonalization(personalization, fallback = 'Fallback') {
      let personalizationString = `[%${personalization} | ${fallback}%]`;
      if (!fallback || !fallback.length) {
        personalizationString = `[%${personalization}%]`;
      }
      this.$copyText(`${personalizationString}`).then(
        () => {
          this.$message({ type: 'success', message: 'Copied!' });
        },
        () => {
          this.$message({
            type: 'error',
            message: 'Something wrong happened while trying to copy...',
          });
        }
      );
    },
    saveAndCloseBlock() {
      EventBus.$emit('editor.close');
    },
    attributeEdited: _.debounce(() => {
      EventBus.$emit('email.edit.attributes');
    }, 300),
    toggleFontStyle() {
      if (this.currentElement.attributes['font-style'] === 'italic') {
        this.currentElement.attributes['font-style'] = null;
        this.italic = false;
      } else {
        this.currentElement.attributes['font-style'] = 'italic';
        this.italic = true;
      }

      this.attributeEdited();
    },
    toggleFontWeight(setting) {
      if (
        setting === 800 &&
        this.currentElement.attributes['font-weight'] === 800
      ) {
        this.currentElement.attributes['font-weight'] = 'bold';
      } else if (setting === this.currentElement.attributes['font-weight']) {
        this.currentElement.attributes['font-weight'] = null;
      } else {
        this.currentElement.attributes['font-weight'] = setting;
      }

      this.attributeEdited();
    },
    toggleFontFamily(selectedOption) {
      if (selectedOption.safe) {
        this.currentElement.attributes['font-family'] = selectedOption.value;
      } else {
        this.currentElement.attributes['font-family'] = selectedOption.value;
        const payload = {
          type: 'fonts',
          name: selectedOption.label,
          url: `https://fonts.googleapis.com/css2?family=${selectedOption.label.replace(' ', '+')}:ital,wght@0,300;0,400;0,500;0,700;0,800;1,300;1,400;1,500;1,700;1,800&display=swap`,
        };
        EventBus.$emit('email.edit.fonts', payload);
      }

      this.attributeEdited();
    },
    spacingTopEdited: _.debounce(function customFunction(value) {
      this.currentElement.attributes['padding-top'] = `${value}px`;
      this.attributeEdited();
    }, 300),
    spacingBottomEdited: _.debounce(function customFunction(value) {
      this.currentElement.attributes['padding-bottom'] = `${value}px`;
      this.attributeEdited();
    }, 300),
    horizontalSpacingEdited: _.debounce(function customFunction(value) {
      this.currentElement.attributes['padding-right'] = `${value}px`;
      this.currentElement.attributes['padding-left'] = `${value}px`;

      this.attributeEdited();
    }, 300),
    addFontSize: _.debounce(function customFunction(size) {
      if (size.replace(' ', '').indexOf('px') > -1) {
        this.currentElement.attributes['font-size'] = size;
      } else {
        if (isNaN(Number(size))) {
          return;
        }

        this.currentElement.attributes['font-size'] = `${Number(size)}px`;
      }

      this.attributeEdited();
    }, 300),
    fontColorEdited: _.debounce(function customFunction(data) {
      this.currentElement.attributes.color = data.hex;
      this.attributeEdited();
    }, 300),
    backgroundColorEdited: _.debounce(function customFunction(data) {
      this.currentElement.attributes['container-background-color'] = data.hex;
      this.attributeEdited();
    }, 300),
    toggleSidebarTab(tab) {
      this.sidebar_tabs.build = false;
      this.sidebar_tabs.style = false;

      this.sidebar_tabs[tab] = true;
    },
    initTinyMCE() {
      let toolbar =
        'bold italic underline removeformat | numlist bullist | link | forecolor';
      if (this.contextAccount.brand_restriction) {
        toolbar = 'bold italic underline removeformat | numlist bullist | link';
      }
      window.tinymce.init({
        menubar: false,
        toolbar,
        target: this.$refs.content,
        branding: false,
        browser_spellcheck: true,
        theme: 'modern',
        skin_url: '/static/skins/lightgray',
        plugins: [
          'link',
          'autoresize',
          'textcolor',
          'colorpicker',
          'paste',
          'advlist',
          'lists',
        ],

        // Link plugin options
        default_link_target: '_blank',
        link_title: false,
        target_list: false,

        autoresize_bottom_margin: 8,
        paste_as_text: true,
        statusbar: false,
        min_height: 1000,
        // Remove <p> tags
        forced_root_block: false,
        init_instance_callback: (editor) => {
          editor.on('KeyUp', () => {
            this.currentElement.content = editor.getContent();

            this.attributeEdited();
          });
          editor.on('Change', () => {
            this.currentElement.content = editor.getContent();

            this.attributeEdited();
          });

          editor.setContent(this.currentElement.content);
        },
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.vc-sketch {
  position: absolute;
  z-index: 100;
}

.footer {
  position: fixed;
  display: flex;
  align-items: center;
  bottom: 0;
  width: 100%;
  border-top: 1px solid rgb(205, 215, 226);
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  padding-left: 1.5rem;
  background-color: white;
  z-index: 1001;
}

.footer button {
  margin-right: 0.5rem;
}

.tabs {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.tabs a {
  width: 50%;
  padding-top: 1rem;
  padding-bottom: 1rem;
  color: rgb(29, 54, 75);
  font-size: 0.875rem;
  text-align: center;
  border-bottom: 2px solid rgb(217, 231, 240);
  transition: all 150ms ease-in-out;
}

.tabs a:hover,
.tabs a.active {
  text-decoration: none;
  border-bottom: 2px solid var(--xpl-color-secondary-lm);
}

.banner {
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 1.5rem;
  background-color: var(--xpl-color-background-lm);
  border-top: 1px solid #d9e7f0;
  border-bottom: 1px solid #d9e7f0;
  font-size: 0.75rem;
  line-height: 1rem;
  color: rgb(139, 155, 172);
  text-transform: uppercase;
  margin-bottom: 1rem;
}

form {
  padding-left: 1.5rem;
  padding-right: 1.5rem;
}

label {
  font-size: 0.875rem;
  line-height: 20px;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}

.alignments,
.styles {
  display: flex;
  align-items: center;
}

.alignments .alignment,
.styles .style {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.25rem;
  height: 2.5rem;
  border-radius: 6px;
  background-color: rgb(255, 255, 255);
  border: 1px solid rgb(175, 188, 202);
  margin-right: 0.25rem;
  transition: all 150ms ease-in-out;
  color: #617080;
}

.alignments .alignment:last-child,
.styles .style:last-child {
  margin-right: 0;
}

.alignments .alignment:hover,
.alignments .alignment.selected,
.styles .style:hover,
.styles .style.selected {
  border: 2px solid var(--xpl-color-secondary-lm);
  color: var(--xpl-color-secondary-lm);
}

.styles .style {
  font-size: 0.75rem;
}

.group {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.group .form-group {
  margin-right: 0.5rem;
}

.group .form-group:last-child {
  margin-right: 0;
}

.input-group {
  z-index: 0;
}

.input-group-addon {
  padding: 0.25rem 0.5rem;
  padding-right: 0;
}

.input-group .form-control {
  z-index: 1 !important;
}

input[readonly] {
  background-color: white;
}

.build_tab,
.style_tab {
  padding-bottom: 4rem;
}

.build_tab textarea {
  height: 15rem;
  min-height: 15rem;
}

.personalizations-container {
  padding-left: 1rem;
  padding-right: 1rem;
  padding-bottom: 1rem;
}

.personalizations {
  margin-top: 0.875rem;
}

.personalization {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
  line-height: 1.25rem;
  margin-top: 1rem;
}

.personalizations .personalization:first-child {
  margin-top: 0;
}

.personalization a {
  color: rgb(46, 68, 87);
  text-decoration: underline;
}

.personalization a:hover {
  text-decoration: none;
}
</style>
