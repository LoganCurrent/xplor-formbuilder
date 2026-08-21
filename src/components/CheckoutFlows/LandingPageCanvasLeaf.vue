<template>
  <div
    v-if="block.type === 'system.title' && isEditingSetting('name')"
    data-inline-editor
    class="name editable-copy"
    :style="textStyle({ fontSize: 18, fontWeight: 600 })"
    contenteditable="true"
    @blur="$emit('commit-setting', 'name', $event)"
    @keydown="$emit('setting-keydown', 'name', $event)"
  ></div>
  <div
    v-else-if="block.type === 'system.title'"
    class="name editable-copy"
    :style="textStyle({ fontSize: 18, fontWeight: 600 })"
    @click.stop="$emit('setting-click', 'name', $event)"
    v-html="settingHtml('name', 'Title')"
  ></div>
  <div
    v-else-if="
      block.type === 'system.description' && isEditingSetting('description')
    "
    data-inline-editor
    class="description editable-copy"
    :style="textStyle({ fontSize: 16 })"
    contenteditable="true"
    @blur="$emit('commit-setting', 'description', $event)"
    @keydown="$emit('setting-keydown', 'description', $event)"
  ></div>
  <div
    v-else-if="block.type === 'system.description'"
    class="description editable-copy"
    :style="textStyle({ fontSize: 16 })"
    @click.stop="$emit('setting-click', 'description', $event)"
    v-html="settingHtml('description', 'Description')"
  ></div>
  <div
    v-else-if="block.type === 'system.price'"
    class="pricing locked-copy"
    :style="textStyle({ fontSize: 20, fontWeight: 600 })"
  >
    {{ formattedPrice }}
  </div>
  <div
    v-else-if="block.type === 'system.remaining'"
    class="remaining locked-copy"
    :class="{ muted: !settings.globalLimit }"
    :style="textStyle({ fontSize: 16, fontWeight: 600 })"
  >
    {{
      settings.globalLimit
        ? 'Limited availability'
        : 'Remaining (hidden until a limit is set)'
    }}
  </div>
  <div v-else-if="block.type === 'system.checkoutPackage'" class="checkout-package">
    <div
      class="cta editable-copy"
      :style="checkoutButtonStyle"
      @click.stop="$emit('setting-click', 'button_text', $event)"
    >
      <span
        v-if="isEditingSetting('button_text')"
        data-inline-editor
        contenteditable="true"
        @blur="$emit('commit-setting', 'button_text', $event)"
        @keydown="$emit('setting-keydown', 'button_text', $event)"
      ></span>
      <span
        v-else
        v-html="settingHtml('button_text', 'Buy now')"
      ></span>
    </div>
    <div class="help-footer">
      Need help? Email us at
      <span
        v-if="isEditingSetting('email')"
        data-inline-editor
        class="contact-value editable-copy"
        contenteditable="true"
        @blur="$emit('commit-setting', 'email', $event)"
        @keydown="$emit('setting-keydown', 'email', $event)"
      >{{ settingDisplay('email', '') }}</span>
      <span
        v-else
        class="contact-value editable-copy"
        :class="{ placeholder: !settings.email }"
        @click.stop="$emit('setting-click', 'email', $event)"
      >{{ settings.email || 'Add email' }}</span>
      or call us at
      <span
        v-if="isEditingSetting('phone')"
        data-inline-editor
        class="contact-value editable-copy"
        contenteditable="true"
        @blur="$emit('commit-setting', 'phone', $event)"
        @keydown="$emit('setting-keydown', 'phone', $event)"
      >{{ settingDisplay('phone', '') }}</span>
      <span
        v-else
        class="contact-value editable-copy"
        :class="{ placeholder: !settings.phone }"
        @click.stop="$emit('setting-click', 'phone', $event)"
      >{{ settings.phone || 'Add phone' }}</span>
    </div>
  </div>
  <h2
    v-else-if="block.type === 'heading' && editing"
    data-inline-editor
    class="custom-heading editable-copy"
    :style="textStyle({ fontSize: 24, fontWeight: 600 })"
    contenteditable="true"
    @blur="$emit('commit-edit', $event)"
    @keydown="$emit('editor-keydown', $event)"
  ></h2>
  <h2
    v-else-if="block.type === 'heading'"
    class="custom-heading editable-copy"
    :style="textStyle({ fontSize: 24, fontWeight: 600 })"
    @click.stop="$emit('editable-click', $event)"
    v-html="inlineHtml('Heading')"
  ></h2>
  <p
    v-else-if="block.type === 'text' && editing"
    data-inline-editor
    class="custom-text editable-copy"
    :style="textStyle({ fontSize: 16 })"
    contenteditable="true"
    @blur="$emit('commit-edit', $event)"
    @keydown="$emit('editor-keydown', $event)"
  ></p>
  <p
    v-else-if="block.type === 'text'"
    class="custom-text editable-copy"
    :style="textStyle({ fontSize: 16 })"
    @click.stop="$emit('editable-click', $event)"
    v-html="inlineHtml('Add your text here')"
  ></p>
  <img
    v-else-if="block.type === 'image' && prop('src', '')"
    class="custom-image"
    draggable="false"
    :src="prop('src', '')"
    :alt="prop('alt', '')"
    :style="imageStyle"
  />
  <div
    v-else-if="block.type === 'image'"
    class="image-placeholder"
    :style="imageStyle"
  >
    Image
  </div>
  <div
    v-else-if="block.type === 'button'"
    class="custom-button editable-copy"
    :style="buttonStyle"
    @click.stop="$emit('editable-click', $event)"
  >
    <span
      v-if="editing"
      data-inline-editor
      contenteditable="true"
      @blur="$emit('commit-edit', $event)"
      @keydown="$emit('editor-keydown', $event)"
    ></span>
    <span v-else v-html="inlineHtml('Click here')"></span>
  </div>
  <hr
    v-else-if="block.type === 'divider'"
    class="custom-divider"
    :style="{
      borderTopWidth: prop('thickness', 1) + 'px',
      borderTopColor: prop('color', '#D9E7F0'),
      ...imageMargins,
    }"
  />
</template>
<script>
import { cssFontFamily } from '@/utils/landingPageFonts';
import {
  checkoutCtaSizeStyle,
  paddingStyleFromBlock,
  sanitizeInlineHtml,
} from '@/utils/landingPageLayout';

export default {
  name: 'LandingPageCanvasLeaf',
  props: {
    block: {
      type: Object,
      required: true,
    },
    editing: {
      type: Boolean,
      default: false,
    },
    settings: {
      type: Object,
      default: () => ({}),
    },
    formattedPrice: {
      type: String,
      default: '',
    },
    editingSettingKey: {
      type: String,
      default: null,
    },
    pageFont: {
      type: String,
      default: 'Avenir',
    },
    previewFontFamily: {
      type: String,
      default: null,
    },
    previewBlockId: {
      type: String,
      default: null,
    },
  },
  computed: {
    imageMargins() {
      const align = this.blockAlign;
      if (align === 'left') {
        return { marginLeft: 0, marginRight: 'auto' };
      }
      if (align === 'right') {
        return { marginLeft: 'auto', marginRight: 0 };
      }
      return { marginLeft: 'auto', marginRight: 'auto' };
    },
    imageStyle() {
      return {
        width: '100%',
        height: 'auto',
        display: 'block',
      };
    },
    buttonStyle() {
      const family =
        this.previewBlockId === this.block.id && this.previewFontFamily
          ? this.previewFontFamily
          : this.prop('fontFamily', this.pageFont);
      return {
        backgroundColor: this.prop('backgroundColor', '#00152A'),
        color: this.prop('color', '#FFFFFF'),
        fontSize: `${this.prop('fontSize', 16)}px`,
        fontFamily: cssFontFamily(family),
        fontWeight: this.prop('fontWeight', 600),
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        height: '100%',
        flex: '1 1 auto',
        alignSelf: 'stretch',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        ...paddingStyleFromBlock(this.block),
      };
    },
    checkoutButtonStyle() {
      const family =
        this.previewBlockId === this.block.id && this.previewFontFamily
          ? this.previewFontFamily
          : this.prop('fontFamily', this.pageFont);
      return {
        backgroundColor: this.settings.button_color || '#00152A',
        borderColor: this.settings.button_color || '#00152A',
        color: this.prop('color', '#FFFFFF'),
        fontSize: `${this.prop('fontSize', 16)}px`,
        fontFamily: cssFontFamily(family),
        fontWeight: this.prop('fontWeight', 600),
        ...checkoutCtaSizeStyle(this.block),
        ...paddingStyleFromBlock(this.block),
      };
    },
    blockAlign() {
      const align = this.prop('align', 'center');
      if (align === 'left' || align === 'right') {
        return align;
      }
      return 'center';
    },
  },
  methods: {
    isEditingSetting(key) {
      return this.editingSettingKey === key;
    },
    settingDisplay(key, fallback) {
      const value = this.settings[key];
      return value == null || value === '' ? fallback : value;
    },
    settingHtml(key, fallback) {
      const value = this.settings[key];
      if (value == null || value === '') {
        return fallback;
      }
      return sanitizeInlineHtml(value);
    },
    prop(key, fallback) {
      const value = this.block.props && this.block.props[key];
      return value == null || value === '' ? fallback : value;
    },
    inlineHtml(fallback) {
      const value = this.block.props && this.block.props.text;
      if (value == null || value === '') {
        return fallback;
      }
      return sanitizeInlineHtml(value);
    },
    textStyle(defaults) {
      const family =
        this.previewBlockId === this.block.id && this.previewFontFamily
          ? this.previewFontFamily
          : this.prop('fontFamily', this.pageFont);
      return {
        fontSize: `${this.prop('fontSize', defaults.fontSize)}px`,
        color: this.prop('color', '#00152A'),
        fontFamily: cssFontFamily(family),
        fontWeight: this.prop('fontWeight', defaults.fontWeight || 400),
        textAlign: this.blockAlign,
      };
    },
  },
};
</script>
<style scoped>
.editable-copy {
  cursor: text;
}
.locked-copy {
  cursor: pointer;
}
.name {
  margin: 0;
}
.description {
  margin: 0;
  line-height: 1.5;
}
.pricing,
.remaining {
  margin: 0;
}
.remaining.muted {
  font-weight: 400;
  color: #8b9bac;
}
.checkout-package {
  width: 100%;
}
.cta {
  color: #fff;
  border: none;
  padding: 0.75rem 1rem;
  font-weight: 600;
  border-radius: 4px;
  text-align: center;
  box-sizing: border-box;
  white-space: nowrap;
}
.help-footer {
  margin-top: 1rem;
  margin-left: calc(-1 * var(--card-pad-left, 20px));
  margin-right: calc(-1 * var(--card-pad-right, 20px));
  margin-bottom: calc(-1 * var(--card-pad-bottom, 0px));
  padding: 0.75rem;
  background: rgb(235, 244, 250);
  border-bottom-left-radius: var(--card-radius, 0px);
  border-bottom-right-radius: var(--card-radius, 0px);
  font-size: 0.625rem;
  font-weight: 600;
  color: rgb(97, 112, 128);
  text-align: center;
}
.contact-value {
  color: #2e4457;
  text-decoration: underline;
  cursor: text;
}
.contact-value.placeholder {
  color: #8b9bac;
  text-decoration-style: dotted;
}
.description[data-inline-editor] {
  white-space: pre-wrap;
}
.custom-heading {
  margin: 0;
}
.custom-text {
  margin: 0;
  line-height: 1.5;
}
.custom-button {
  width: 100%;
  min-width: 0;
  color: #fff;
  border: none;
  padding: 0.75rem 1.25rem;
  font-weight: 600;
  border-radius: 4px;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  box-sizing: border-box;
  white-space: nowrap;
}
.custom-image {
  display: block;
  max-width: 100%;
  margin-bottom: 0;
  -webkit-user-drag: none;
}
.image-placeholder {
  min-height: 80px;
  margin-bottom: 0;
  background: #f3f6f9;
  border: 1px dashed #d9e7f0;
  color: #617080;
  display: flex;
  align-items: center;
  justify-content: center;
}
.custom-divider {
  border: none;
  border-top-style: solid;
  margin-top: 0;
  margin-bottom: 0;
  width: 100%;
}
[data-inline-editor] {
  outline: none;
  cursor: text;
  min-width: 1ch;
  box-sizing: border-box;
}
.custom-text[data-inline-editor] {
  white-space: pre-wrap;
}
</style>
