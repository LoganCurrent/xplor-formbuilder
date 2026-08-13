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

    <div class="build_tab" v-show="sidebar_tabs.build">
      <form @submit.prevent>
        <div class="form-group">
          <div>
            <img
              :src="currentElement.attributes.src"
              class="img-fluid"
              id="currentImage"
            />
          </div>
          <button
            type="button"
            class="xpl-button xpl-button--secondary"
            @click.stop="assetBrowser"
          >
            Replace
          </button>
        </div>
      </form>

      <div class="banner">Image Link</div>

      <form @submit.prevent>
        <div class="form-group">
          <label>Link Type</label>
          <ApolloSelect
            v-model="link_type"
            placeholder="Link Type"
            style="width: 100%"
            :choices="linkTypeChoices"
          />
        </div>

        <div v-if="link_type !== 'Landing Page'">
          <div class="form-group">
            <label>{{ link_type === 'Web Address' ? 'Link' : 'Email' }}</label>
            <input
              type="text"
              v-model="link"
              class="form-control"
              placeholder="https://brandbot.com"
              @input="hrefEdited"
              @touch="v$.link.$touch()"
              v-if="link_type === 'Web Address'"
            />
            <input
              type="email"
              v-model="link"
              class="form-control"
              placeholder="me@email.com"
              @input="hrefEdited"
              @touch="v$.link.$touch()"
              v-if="link_type === 'Email Address'"
            />
            <div
              class="small helper text-danger"
              v-if="link_type === 'Email Address' && link && v$.link.$invalid"
            >
              Please make sure your email is valid.
            </div>
            <a
              href="#"
              class="small helper"
              @click.prevent="save_link = true"
              v-if="link"
              >Click here to save this
              {{ link_type === 'Web Address' ? 'link' : 'email' }}.</a
            >
          </div>

          <div class="form-group" v-if="save_link">
            <label
              >{{ link_type === 'Web Address' ? 'Link' : 'Email' }} Name</label
            >
            <input
              type="text"
              v-model="link_name"
              class="form-control"
              placeholder="Name"
            />
          </div>

          <div class="form-group" v-if="save_link">
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="saveLink"
              :disabled="!link_name"
            >
              Save Link
            </button>
          </div>

          <div class="form-group">
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              @click="show_saved_links_modal = !show_saved_links_modal"
            >
              Select from Saved Links
            </button>
          </div>
        </div>

        <div v-if="link_type === 'Landing Page'">
          <BBForm style="padding: 0">
            <BBFormItem>
              <label>Link</label>
              <ApolloInput
                v-model="link"
                :disabled="true"
                placeholder="Landing Page URL"
              />
            </BBFormItem>
          </BBForm>
          <ApolloButton variant="secondary" @click="landingPageModal"
            >Landing Pages</ApolloButton
          >
        </div>
      </form>
    </div>

    <div class="style_tab" v-show="sidebar_tabs.style">
      <div class="banner">Image Styling</div>
      <form @submit.prevent>
        <div class="form-group">
          <label>Image Width</label>
          <input
            type="number"
            ref="image_width"
            data-testid="image-width"
            class="form-control"
            min="1"
            @input="imageWidthEdited($event.target.value)"
          />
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
      </form>
      <div class="banner">Container Styling</div>

      <form @submit.prevent>
        <div class="group">
          <div class="form-group">
            <label>Spacing Top</label>
            <input
              type="number"
              ref="spacing_top"
              class="form-control"
              min="0"
              @input="spacingTopEdited($event.target.value)"
            />
          </div>

          <div class="form-group">
            <label>Spacing Bottom</label>
            <input
              type="number"
              ref="spacing_bottom"
              class="form-control"
              min="0"
              @input="spacingBottomEdited($event.target.value)"
            />
          </div>
        </div>

        <div class="form-group">
          <label>Horizontal Spacing</label>
          <input
            type="number"
            ref="horizontal_spacing"
            class="form-control"
            min="0"
            @input="horizontalSpacingEdited($event.target.value)"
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

    <SavedLinksModal v-if="show_saved_links_modal" />

    <div class="footer">
      <button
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
import * as api from '@/api';
import _ from 'lodash';
import { email, required } from '@vuelidate/validators';
import SavedLinksModal from './SavedLinksModal.vue';
import useVuelidate from '@vuelidate/core';

export default {
  props: ['currentElementProp'],
  computed: {
    currentElement() {
      return this.currentElementProp;
    },
    // URL-aware context account (BTQ2-151 / T85): follow the tab's URL account
    // via contextAccount so brand-restriction gating resolves from the URL
    // account when multiAccountEnabled is on.
    contextAccount() {
      return this.$store.getters.contextAccount;
    },
    linkTypeChoices() {
      const choices = [
        { label: 'Web Address', value: 'Web Address' },
        { label: 'Email Address', value: 'Email Address' },
      ];
      if (!this.$store.getters.isUIAVendor) {
        choices.push({ label: 'Landing Page', value: 'Landing Page' });
      }
      return choices;
    },
  },
  components: {
    SavedLinksModal,
  },
  setup: () => ({ v$: useVuelidate() }),
  data() {
    return {
      save_link: false,
      link_name: '',
      link: '',
      link_type: 'Web Address',
      show_saved_links_modal: false,
      background_color: {
        hex: null,
      },
      sidebar_tabs: {
        build: true,
        style: false,
      },
      editor: null,
    };
  },
  validations() {
    if (this.link_type === 'Email Address') {
      return {
        link: {
          required,
          email,
        },
      };
    }

    return {
      link: {
        required,
      },
    };
  },
  mounted() {
    EventBus.$on('landing_page.link', (link) => {
      if (link.indexOf('.html') === -1) {
        this.link = `${link}.html`;
      } else {
        this.link = link;
      }
      this.hrefEdited();
    });

    EventBus.$on('asset_browser.select', (url) => {
      this.currentElement.attributes.src = url;
      this.attributeEdited();
    });

    EventBus.$on('saved_links_modal.close', () => {
      this.show_saved_links_modal = false;
    });

    EventBus.$on('saved_links_modal.selected', (link) => {
      this.link = link.url;
      this.hrefEdited();
      this.show_saved_links_modal = false;
    });

    if (this.syncLinkFromElement(this.currentElement)) {
      this.attributeEdited();
    }
    this.link_type = this.getLinkTypeFromHref(
      this.currentElement.attributes.href
    );
    this.background_color.hex =
      this.currentElement.attributes['container-background-color'];
    this.$refs.image_width.value = this.currentElement.attributes.width
      ? this.currentElement.attributes.width.replace('px', '')
      : null;
    this.$refs.spacing_top.value = this.currentElement.attributes['padding-top']
      ? this.currentElement.attributes['padding-top'].replace('px', '')
      : null;
    this.$refs.spacing_bottom.value = this.currentElement.attributes[
      'padding-bottom'
    ]
      ? this.currentElement.attributes['padding-bottom'].replace('px', '')
      : null;
    this.$refs.horizontal_spacing.value = this.currentElement.attributes[
      'padding-right'
    ]
      ? this.currentElement.attributes['padding-right'].replace('px', '')
      : null;
  },
  beforeUnmount() {
    EventBus.$off('asset_browser.select');
    EventBus.$off('saved_links_modal.selected');
    EventBus.$off('saved_links_modal.close');
    EventBus.$off('landing_page.link');
  },
  watch: {
    currentElement(newVal) {
      if (this.syncLinkFromElement(newVal)) {
        this.attributeEdited();
      }
      this.link_type = this.getLinkTypeFromHref(newVal.attributes.href);
      this.background_color.hex =
        newVal.attributes['container-background-color'];
      this.$refs.image_width.value = newVal.attributes.width
        ? newVal.attributes.width.replace('px', '')
        : null;
      this.$refs.spacing_top.value = newVal.attributes['padding-top']
        ? newVal.attributes['padding-top'].replace('px', '')
        : null;
      this.$refs.spacing_bottom.value = newVal.attributes['padding-bottom']
        ? newVal.attributes['padding-bottom'].replace('px', '')
        : null;
      this.$refs.horizontal_spacing.value = newVal.attributes['padding-right']
        ? newVal.attributes['padding-right'].replace('px', '')
        : null;
    },
  },
  methods: {
    getLinkTypeFromHref(href) {
      const trimmed = href != null ? String(href).trim() : '';
      if (!trimmed || trimmed.toLowerCase() === 'null') return 'Web Address';
      return trimmed.toLowerCase().startsWith('mailto:')
        ? 'Email Address'
        : 'Web Address';
    },
    syncLinkFromElement(el) {
      if (!el || !el.attributes) {
        this.link = '';
        return false;
      }
      const href = el.attributes.href;
      const trimmed = href != null ? String(href).trim() : '';
      if (!trimmed || trimmed.toLowerCase() === 'null') {
        if (!Object.prototype.hasOwnProperty.call(el.attributes, 'href')) {
          this.link = '';
          return false;
        }
        delete el.attributes.href;
        this.link = '';
        return true;
      }
      this.link = String(href).replace(/^mailto:/i, '');
      return false;
    },
    assetBrowser() {
      EventBus.$emit('asset_browser.open');
    },
    landingPageModal() {
      EventBus.$emit('landing_page.open');
    },
    saveAndCloseBlock() {
      EventBus.$emit('editor.close');
    },
    saveLink() {
      if (!this.save_link) {
        return;
      }

      if (!this.link_name.length) {
        this.$message({ type: 'error', message: 'Please name your link.' });
      }

      const payload = {
        type: 'link',
        link: this.link,
        link_name: this.link_name,
      };

      api
        .saveSavedLinks(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.link_name = '';
          this.save_link = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleSidebarTab(tab) {
      this.sidebar_tabs.build = false;
      this.sidebar_tabs.style = false;

      this.sidebar_tabs[tab] = true;
    },
    editImage() {
      //
    },
    attributeEdited: _.debounce(() => {
      EventBus.$emit('email.edit.attributes');
    }, 300),
    backgroundColorEdited: _.debounce(function customFunction(data) {
      this.currentElement.attributes['container-background-color'] = data.hex;
      this.attributeEdited();
    }, 300),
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
    imageWidthEdited: _.debounce(function customFunction(value) {
      this.currentElement.attributes.width = `${value}px`;
      this.attributeEdited();
    }, 300),
    hrefEdited: _.debounce(function customFunction() {
      const trimmed = String(this.link ?? '').trim();
      if (!trimmed || trimmed.toLowerCase() === 'null') {
        delete this.currentElement.attributes.href;
        this.attributeEdited();
        return;
      }

      let link = trimmed;
      if (this.link_type === 'Email Address') {
        link = `mailto:${trimmed}`;
      } else if (
        this.link_type === 'Web Address' &&
        !trimmed.toLowerCase().startsWith('http') &&
        !trimmed.includes('%')
      ) {
        link = `http://${trimmed}`;
      }

      this.currentElement.attributes.href = link;
      this.attributeEdited();
    }, 300),
  },
};
</script>
<style lang="scss" scoped>
.footer {
  position: fixed;
  bottom: 0;
  width: 100%;
  border-top: 1px solid rgb(205, 215, 226);
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  padding-left: 1.5rem;
  background-color: white;
  z-index: 1001;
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

.alignments {
  display: flex;
  align-items: center;
}

.alignments .alignment {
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

.alignments .alignment:last-child {
  margin-right: 0;
}

.alignments .alignment:hover,
.alignments .alignment.selected {
  border: 2px solid var(--xpl-color-secondary-lm);
  color: var(--xpl-color-secondary-lm);
}

input[readonly] {
  background-color: white;
}

.input-group-addon {
  padding: 0.25rem 0.5rem;
  padding-right: 0;
}

.input-group .form-control {
  z-index: 1 !important;
}

.build_tab,
.style_tab {
  padding-bottom: 4rem;
}

img {
  margin-top: 2rem;
  max-height: 9.375rem;
  margin-bottom: 2rem;
}

.build_tab button {
  margin-right: 1rem;
}

.build_tab a {
  font-size: 0.875rem;
  color: rgb(46, 68, 87);
  text-decoration: underline;
}
</style>
