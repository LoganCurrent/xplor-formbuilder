<template>
  <div class="inspector">
    <template v-if="selectedCustomBlock">
      <div class="inspector-header">
        <div class="inspector-heading">{{ selectedLabel }}</div>
        <button
          type="button"
          class="inspector-close"
          aria-label="Close"
          @click="$emit('close')"
        >
          <ApolloIcon icon="xmark" :size="14" />
        </button>
      </div>
      <BBForm @submit.prevent>
        <BBFormItem v-if="selectedCustomBlock.type !== 'columns'">
          <label>Align</label>
          <ApolloSelect
            :model-value="propValue('align', 'center')"
            :choices="alignChoices"
            style="width: 100%"
            @update:model-value="patch({ align: $event })"
            @change="patch({ align: $event })"
          />
        </BBFormItem>
        <p
          v-if="selectedCustomBlock.type === 'columns'"
          class="inspector-help"
        >
          Drag title, body, price, or other components into a column.
        </p>
        <BBFormItem v-if="selectedCustomBlock.type === 'columns'">
          <label>Columns</label>
          <ApolloSelect
            :model-value="propValue('count', 2)"
            :choices="columnCountChoices"
            style="width: 100%"
            @update:model-value="patch({ count: Number($event) })"
            @change="patch({ count: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'columns'">
          <label>Gap (px)</label>
          <ApolloInput
            type="number"
            :model-value="propValue('gap', 16)"
            style="width: 100%"
            @update:model-value="patch({ gap: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'columns'">
          <label>Divider colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('dividerColor', '#D9E7F0')"
            @update:model-value="patch({ dividerColor: $event })"
            @change="commitColor({ dividerColor: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'columns'">
          <label>Divider thickness</label>
          <ApolloInput
            type="number"
            :model-value="propValue('dividerThickness', 1)"
            style="width: 100%"
            @update:model-value="patch({ dividerThickness: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsText">
          <label>Text</label>
          <ApolloInput
            :model-value="propValue('text', '')"
            :multiline="selectedCustomBlock.type === 'text'"
            style="width: 100%"
            @update:model-value="patch({ text: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsTypography">
          <label>Font size</label>
          <ApolloInput
            type="number"
            :model-value="propValue('fontSize', 16)"
            style="width: 100%"
            @update:model-value="patch({ fontSize: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsTypography">
          <label>Colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('color', '#00152A')"
            @update:model-value="patch({ color: $event })"
            @change="commitColor({ color: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsTypography">
          <label>Font</label>
          <LandingPageFontSelect
            :model-value="propValue('fontFamily', pageFont || 'Avenir')"
            @update:model-value="patch({ fontFamily: $event })"
            @change="patch({ fontFamily: $event })"
            @preview="onFontPreview"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'image'">
          <label>Image</label>
          <ApolloInputFile
            accept="image/*"
            :http-request="uploadSelectedImage"
          >
            <ApolloButton size="sm" variant="secondary">Change Image</ApolloButton>
          </ApolloInputFile>
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'image'">
          <label>Width (%)</label>
          <ApolloInput
            type="number"
            :model-value="propValue('width', 100)"
            style="width: 100%"
            @update:model-value="patch({ width: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'image'">
          <label>Alt text</label>
          <ApolloInput
            :model-value="propValue('alt', '')"
            style="width: 100%"
            @update:model-value="patch({ alt: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'button'">
          <label>Link URL</label>
          <ApolloInput
            :model-value="propValue('href', '')"
            placeholder="https://"
            style="width: 100%"
            @update:model-value="patch({ href: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'button'">
          <label>Button colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('backgroundColor', '#00152A')"
            @update:model-value="patch({ backgroundColor: $event })"
            @change="commitColor({ backgroundColor: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'button'">
          <label>Text colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('color', '#FFFFFF')"
            @update:model-value="patch({ color: $event })"
            @change="commitColor({ color: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'divider'">
          <label>Colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('color', '#D9E7F0')"
            @update:model-value="patch({ color: $event })"
            @change="commitColor({ color: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'divider'">
          <label>Thickness</label>
          <ApolloInput
            type="number"
            :model-value="propValue('thickness', 1)"
            style="width: 100%"
            @update:model-value="patch({ thickness: Number($event) })"
          />
        </BBFormItem>
        <LandingPageSpacingFields
          :block="selectedCustomBlock"
          @update-props="patch"
        />
        <ApolloButton variant="secondary" size="sm" @click="$emit('remove')">
          Remove
        </ApolloButton>
      </BBForm>
    </template>
    <template v-else-if="selectedSystemBlock">
      <div class="inspector-header">
        <div class="inspector-heading">{{ selectedLabel }}</div>
        <button
          type="button"
          class="inspector-close"
          aria-label="Close"
          @click="$emit('close')"
        >
          <ApolloIcon icon="xmark" :size="14" />
        </button>
      </div>
      <p v-if="selectedSystemBlock.type === 'system.checkoutPackage'" class="inspector-help">
        Click Buy now, email, or phone on the page to edit.
      </p>
      <p v-else-if="isSystemCopyBlock" class="inspector-help">
        Click this text on the page to edit. You can still change typography
        here.
      </p>
      <BBForm @submit.prevent>
        <BBFormItem v-if="showsSystemAlign">
          <label>Align</label>
          <ApolloSelect
            :model-value="propValue('align', 'center')"
            :choices="alignChoices"
            style="width: 100%"
            @update:model-value="patch({ align: $event })"
            @change="patch({ align: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="isCheckoutPackage">
          <label>Button colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="settingValue('button_color', '#00152A')"
            @update:model-value="patchSetting('button_color', $event)"
            @change="commitSetting('button_color', $event)"
          />
        </BBFormItem>
        <BBFormItem v-if="showsSystemTypography">
          <label>Font size</label>
          <ApolloInput
            type="number"
            :model-value="propValue('fontSize', systemFontSize)"
            style="width: 100%"
            @update:model-value="patch({ fontSize: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsSystemTypography">
          <label>Colour</label>
          <ApolloInputColor
            size="medium"
            :model-value="propValue('color', '#00152A')"
            @update:model-value="patch({ color: $event })"
            @change="commitColor({ color: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsSystemTypography">
          <label>Font</label>
          <LandingPageFontSelect
            :model-value="propValue('fontFamily', pageFont || 'Avenir')"
            @update:model-value="patch({ fontFamily: $event })"
            @change="patch({ fontFamily: $event })"
            @preview="onFontPreview"
          />
        </BBFormItem>
        <LandingPageSpacingFields
          :block="selectedSystemBlock"
          @update-props="patch"
        />
      </BBForm>
    </template>
    <template v-else>
      <div class="inspector-heading">Page</div>
      <slot />
    </template>
  </div>
</template>
<script>
import { isCustomBlockType } from '@/utils/landingPageLayout';
import LandingPageFontSelect from '@/components/CheckoutFlows/LandingPageFontSelect.vue';
import LandingPageSpacingFields from '@/components/CheckoutFlows/LandingPageSpacingFields.vue';

export default {
  name: 'LandingPageDesignInspector',
  components: {
    LandingPageFontSelect,
    LandingPageSpacingFields,
  },
  props: {
    selectedBlock: {
      type: Object,
      default: null,
    },
    pageFont: {
      type: String,
      default: 'Avenir',
    },
    pageCopy: {
      type: Object,
      default: () => ({}),
    },
  },
  computed: {
    selectedCustomBlock() {
      if (
        this.selectedBlock &&
        isCustomBlockType(this.selectedBlock.type)
      ) {
        return this.selectedBlock;
      }
      return null;
    },
    selectedSystemBlock() {
      if (this.selectedBlock && !this.selectedCustomBlock) {
        return this.selectedBlock;
      }
      return null;
    },
    selectedLabel() {
      const labels = {
        heading: 'Heading',
        text: 'Text',
        image: 'Image',
        button: 'Button',
        columns: 'Columns',
        divider: 'Divider',
        'system.title': 'Title',
        'system.description': 'Body',
        'system.price': 'Price',
        'system.remaining': 'Remaining',
        'system.checkoutPackage': 'Buy now + footer',
      };
      const type =
        this.selectedCustomBlock?.type || this.selectedSystemBlock?.type;
      return labels[type] || 'Block';
    },
    isCheckoutPackage() {
      return this.selectedSystemBlock?.type === 'system.checkoutPackage';
    },
    isSystemCopyBlock() {
      const type = this.selectedSystemBlock?.type;
      return type === 'system.title' || type === 'system.description';
    },
    showsSystemAlign() {
      return this.selectedSystemBlock && !this.isCheckoutPackage;
    },
    showsSystemTypography() {
      const type = this.selectedSystemBlock?.type;
      return (
        type === 'system.title' ||
        type === 'system.description' ||
        type === 'system.price'
      );
    },
    systemFontSize() {
      const type = this.selectedSystemBlock?.type;
      if (type === 'system.title') return 18;
      if (type === 'system.price') return 20;
      return 16;
    },
    showsText() {
      const type = this.selectedCustomBlock?.type;
      return type === 'heading' || type === 'text' || type === 'button';
    },
    showsTypography() {
      const type = this.selectedCustomBlock?.type;
      return type === 'heading' || type === 'text';
    },
    alignChoices() {
      return [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
        { label: 'Right', value: 'right' },
      ];
    },
    columnCountChoices() {
      return [
        { label: '2 columns', value: 2 },
        { label: '3 columns', value: 3 },
      ];
    },
  },
  methods: {
    propValue(key, fallback) {
      const block = this.selectedCustomBlock || this.selectedSystemBlock;
      const value = block?.props?.[key];
      return value == null || value === '' ? fallback : value;
    },
    settingValue(key, fallback) {
      const value = this.pageCopy?.[key];
      if (
        value == null ||
        value === '' ||
        String(value).trim().startsWith('var(')
      ) {
        return fallback;
      }
      return value;
    },
    patch(props) {
      this.$emit('update-props', props);
    },
    commitColor(props) {
      this.patch(props);
      this.$emit('end-history-gesture');
    },
    onFontPreview(font) {
      this.$emit('preview-font', font);
    },
    patchSetting(key, value) {
      this.$emit('update-setting', { key, value });
    },
    commitSetting(key, value) {
      this.patchSetting(key, value);
      this.$emit('end-history-gesture');
    },
    uploadSelectedImage(payload) {
      this.$emit('upload-image', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.inspector-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.inspector-heading {
  font-size: 0.75rem;
  line-height: 1.33;
  color: #617080;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin: 0;
}

.inspector-close {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  margin: -0.25rem -0.25rem 0 0;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #617080;
  cursor: pointer;
}

.inspector-close:hover {
  background: #eef2f5;
  color: #00152a;
}

.inspector-help {
  font-size: 0.75rem;
  color: #8b9bac;
  line-height: 1.4;
  margin-bottom: 1rem;
}
</style>
