<template>
  <div class="insert-ghost" aria-hidden="true">
    <div class="insert-ghost-body">
      <div
        v-if="type === 'system.title'"
        class="name"
        :style="textStyle({ fontSize: 18, fontWeight: 600 })"
      >
        {{ settingDisplay('name', 'Title') }}
      </div>
      <div
        v-else-if="type === 'system.description'"
        class="description"
        :style="textStyle({ fontSize: 16 })"
      >
        {{ settingDisplay('description', 'Description') }}
      </div>
      <div
        v-else-if="type === 'system.price'"
        class="pricing"
        :style="textStyle({ fontSize: 20, fontWeight: 600 })"
      >
        {{ formattedPrice }}
      </div>
      <div v-else-if="type === 'system.remaining'" class="remaining">
        Limited availability
      </div>
      <div v-else-if="type === 'system.checkoutPackage'" class="checkout-ghost">
        <div
          class="cta"
          :style="checkoutButtonStyle"
        >
          {{ settingDisplay('button_text', 'Buy now') }}
        </div>
        <div class="help-footer">
          Need help? Email us at
          <span class="contact-value">{{ settings.email || 'Add email' }}</span>
          or call us at
          <span class="contact-value">{{ settings.phone || 'Add phone' }}</span>
        </div>
      </div>
      <h2
        v-else-if="type === 'heading'"
        class="custom-heading"
        :style="textStyle({ fontSize: 24, fontWeight: 600 })"
      >
        {{ prop('text', 'Heading') }}
      </h2>
      <p
        v-else-if="type === 'text'"
        class="custom-text"
        :style="textStyle({ fontSize: 16 })"
      >
        {{ prop('text', 'Add your text here') }}
      </p>
      <img
        v-else-if="type === 'image' && prop('src', '')"
        class="custom-image"
        :src="prop('src', '')"
        :alt="prop('alt', '')"
        :style="imageStyle"
      />
      <div v-else-if="type === 'image'" class="image-placeholder">Image</div>
      <div
        v-else-if="type === 'button'"
        class="custom-button"
        :style="buttonStyle"
      >
        {{ prop('text', 'Click here') }}
      </div>
      <hr
        v-else-if="type === 'divider'"
        class="custom-divider"
        :style="{
          borderTopWidth: prop('thickness', 1) + 'px',
          borderTopColor: prop('color', '#D9E7F0'),
        }"
      />
      <div v-else-if="type === 'columns'" class="columns-ghost">
        <div class="column-ghost-cell"></div>
        <div class="column-ghost-cell"></div>
      </div>
    </div>
  </div>
</template>
<script>
import { cssFontFamily } from '@/utils/landingPageFonts';
import { paddingStyleFromBlock, plainTextFromHtml } from '@/utils/landingPageLayout';

export default {
  name: 'LandingPageInsertGhost',
  props: {
    type: {
      type: String,
      default: '',
    },
    block: {
      type: Object,
      default: null,
    },
    settings: {
      type: Object,
      default: () => ({}),
    },
    formattedPrice: {
      type: String,
      default: '',
    },
    pageFont: {
      type: String,
      default: 'Avenir',
    },
  },
  computed: {
    imageStyle() {
      return {
        width: this.prop('width', 100) + '%',
        marginLeft: 'auto',
        marginRight: 'auto',
      };
    },
    buttonStyle() {
      return {
        backgroundColor: this.prop('backgroundColor', '#00152A'),
        color: this.prop('color', '#FFFFFF'),
        ...paddingStyleFromBlock(this.block || { type: this.type }),
      };
    },
    checkoutButtonStyle() {
      return {
        backgroundColor: this.settings.button_color || '#00152A',
        ...paddingStyleFromBlock(this.block || { type: this.type }),
      };
    },
  },
  methods: {
    settingDisplay(key, fallback) {
      const value = this.settings[key];
      if (value == null || value === '') {
        return fallback;
      }
      return plainTextFromHtml(value);
    },
    prop(key, fallback) {
      const value = this.block && this.block.props && this.block.props[key];
      if (value == null || value === '') {
        return fallback;
      }
      if (typeof value === 'string' && (key === 'text' || key === 'alt')) {
        return plainTextFromHtml(value);
      }
      return value;
    },
    textStyle(defaults) {
      return {
        fontSize: `${this.prop('fontSize', defaults.fontSize)}px`,
        color: this.prop('color', '#00152A'),
        fontFamily: cssFontFamily(this.prop('fontFamily', this.pageFont)),
        fontWeight: this.prop('fontWeight', defaults.fontWeight || 400),
      };
    },
  },
};
</script>
<style scoped>
.insert-ghost {
  pointer-events: none;
  overflow: hidden;
  padding: 0.35rem;
  text-align: center;
  border: 2px dashed #1589c2;
  border-radius: 6px;
  background: rgba(21, 137, 194, 0.08);
}
.insert-ghost-body {
  opacity: 0.72;
}
.name,
.custom-heading {
  margin: 0;
}
.description,
.custom-text {
  margin: 0;
  line-height: 1.5;
}
.pricing,
.remaining {
  margin: 0;
  font-weight: 600;
}
.cta,
.custom-button {
  color: #fff;
  border: none;
  padding: 0.75rem 1.25rem;
  font-weight: 600;
  border-radius: 4px;
  margin: 0 auto;
  box-sizing: border-box;
  white-space: nowrap;
  text-align: center;
}
.cta {
  width: 100%;
}
.custom-button {
  width: auto;
  min-width: 10rem;
  display: inline-block;
}
.checkout-ghost .help-footer {
  margin: 0.75rem -0.35rem 0;
  padding: 0.75rem;
  background: rgb(235, 244, 250);
  font-size: 0.625rem;
  font-weight: 600;
  color: rgb(97, 112, 128);
  text-align: center;
}
.checkout-ghost .contact-value {
  color: #2e4457;
  text-decoration: underline;
}
.custom-image {
  display: block;
  max-width: 100%;
  margin-bottom: 0;
}
.image-placeholder {
  min-height: 80px;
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
  margin: 0.5rem 0;
  width: 100%;
}
.columns-ghost {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.column-ghost-cell {
  min-height: 2.5rem;
  border: 1px dashed #8b9bac;
  background: #fff;
}
</style>
