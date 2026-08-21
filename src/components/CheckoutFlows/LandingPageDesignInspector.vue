<template>
  <div class="inspector" @keydown.enter.capture="onInspectorEnter">
    <template v-if="isLayoutBlock">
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
      <p v-if="isSectionBlock" class="inspector-help">
        Each row can hold at most two sections. Drop left or right to pair them;
        drop near the top or bottom for a new full-width row.
      </p>
      <p v-else-if="isCardBlock" class="inspector-help">
        Components must live on a card. Drop left or right of a card to sit
        beside it at 47% with a 2% gap. Drop above or below to stack and grow
        the section. Drag any card edge or corner to resize.
      </p>
      <template v-if="isCardBlock">
        <div class="inspector-row">
          <div class="inspector-label">Horizontal position</div>
          <div class="format-buttons">
            <button
              v-for="item in alignChoices"
              :key="'card-h-' + item.value"
              type="button"
              class="format-btn"
              :class="{ active: propValue('align', 'center') === item.value }"
              :aria-label="item.label"
              :aria-pressed="propValue('align', 'center') === item.value"
              @mousedown.prevent
              @click="patchAlign(item.value)"
            >
              <ApolloIcon :icon="item.icon" :size="16" />
            </button>
          </div>
        </div>
        <div class="inspector-row">
          <div class="inspector-label">Vertical position</div>
          <div class="format-buttons">
            <button
              v-for="item in verticalAlignChoices"
              :key="'card-v-' + item.value"
              type="button"
              class="format-btn"
              :class="{
                active: propValue('verticalAlign', 'top') === item.value,
              }"
              :aria-label="item.label"
              :aria-pressed="propValue('verticalAlign', 'top') === item.value"
              @mousedown.prevent
              @click="patchVerticalAlign(item.value)"
            >
              <span
                class="align-mark"
                :class="'align-mark--' + item.mark"
                aria-hidden="true"
              >
                <span class="align-mark-bar" />
                <span v-if="item.mark === 'stretch'" class="align-mark-bar" />
              </span>
            </button>
          </div>
        </div>
        <div class="inspector-row">
          <div class="inspector-label">Content</div>
          <div class="format-buttons">
            <button
              v-for="item in contentAlignChoices"
              :key="'card-c-' + item.value"
              type="button"
              class="format-btn"
              :class="{
                active: propValue('contentAlign', 'top') === item.value,
              }"
              :aria-label="item.label"
              :aria-pressed="propValue('contentAlign', 'top') === item.value"
              @mousedown.prevent
              @click="patch({ contentAlign: item.value })"
            >
              <span
                class="align-mark"
                :class="'align-mark--' + item.mark"
                aria-hidden="true"
              >
                <span class="align-mark-bar" />
              </span>
            </button>
          </div>
        </div>
      </template>
      <BBForm @submit.prevent @keydown.enter.prevent>
        <BBFormItem v-if="isSectionBlock">
          <label>Width (%)</label>
          <ApolloInput
            type="number"
            :model-value="widthFieldValue"
            style="width: 100%"
            @update:model-value="onWidthDraft"
            @change="commitWidth"
            @blur="commitWidth"
          />
        </BBFormItem>
        <BBFormItem v-if="isSectionBlock">
          <label>Height (px)</label>
          <ApolloInput
            type="number"
            :model-value="propValue('minHeight', 400)"
            style="width: 100%"
            @update:model-value="patch({ minHeight: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem class="color-field">
          <label>Background</label>
          <ApolloInputColor
            size="small"
            :model-value="propValue('backgroundColor', isSectionBlock ? '#d6ebec' : '#ffffff')"
            @update:model-value="patch({ backgroundColor: $event })"
            @change="commitColor({ backgroundColor: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="isSectionBlock" class="image-field">
          <label>Background image</label>
          <div class="image-field-actions">
            <ApolloInputFile
              accept="image/*"
              :hide-file-names="true"
              :http-request="uploadSectionImage"
            >
              <ApolloButton native-type="button" size="sm" variant="secondary">Change Image</ApolloButton>
            </ApolloInputFile>
            <ApolloButton
              v-if="propValue('backgroundImage', '')"
              native-type="button"
              size="sm"
              variant="secondary"
              @click="patch({ backgroundImage: '' })"
            >
              Remove
            </ApolloButton>
          </div>
        </BBFormItem>
        <BBFormItem v-if="isSectionBlock">
          <label>Position</label>
          <ApolloSelect
            :model-value="propValue('backgroundPosition', 'center center')"
            :choices="backgroundPositionChoices"
            style="width: 100%"
            @update:model-value="patch({ backgroundPosition: $event })"
            @change="patch({ backgroundPosition: $event })"
          />
        </BBFormItem>
        <template v-if="isCardBlock">
          <BBFormItem>
            <label>Width (%)</label>
            <ApolloInput
              type="number"
              :model-value="widthFieldValue"
              style="width: 100%"
              @update:model-value="onWidthDraft"
              @change="commitWidth"
              @blur="commitWidth"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Height (%)</label>
            <ApolloInput
              type="number"
              :model-value="cardHeightFieldValue"
              style="width: 100%"
              @update:model-value="onCardHeight"
            />
          </BBFormItem>
          <BBFormItem>
            <label>Corner radius (px)</label>
            <ApolloInput
              type="number"
              :model-value="propValue('borderRadius', 0)"
              style="width: 100%"
              @update:model-value="
                patch({ borderRadius: Math.max(0, Number($event)) })
              "
            />
          </BBFormItem>
          <LandingPageSpacingFields :block="selectedCustomBlock" @update-props="patch" />
        </template>
        <ApolloButton
          v-if="canRemoveLayoutBlock"
          native-type="button"
          variant="secondary"
          size="sm"
          @click="$emit('remove')"
        >
          Remove
        </ApolloButton>
      </BBForm>
    </template>
    <template v-else-if="selectedCustomBlock">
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
      <p v-if="showsText" class="inspector-help">
        Click this text on the page to edit.
      </p>
      <div v-if="showsFormatBar" class="inspector-row format-bar">
        <div class="inspector-label">Decoration</div>
        <div class="format-buttons">
          <button
            v-for="item in formatButtons"
            :key="item.command"
            type="button"
            class="format-btn"
            :class="{ active: Boolean(activeFormats[item.state]) }"
            :aria-label="item.label"
            :aria-pressed="Boolean(activeFormats[item.state])"
            @mousedown.prevent
            @click="$emit('format-inline', item.command)"
          >
            <component :is="item.tag">{{ item.char }}</component>
          </button>
        </div>
      </div>
      <div v-if="selectedCustomBlock.type !== 'columns'" class="inspector-row">
        <div class="inspector-label">Align</div>
        <div class="format-buttons">
          <button
            v-for="item in alignChoices"
            :key="'custom-a-' + item.value"
            type="button"
            class="format-btn"
            :class="{ active: propValue('align', 'center') === item.value }"
            :aria-label="item.label"
            :aria-pressed="propValue('align', 'center') === item.value"
            @mousedown.prevent
            @click="patchAlign(item.value)"
          >
            <ApolloIcon :icon="item.icon" :size="16" />
          </button>
        </div>
      </div>
      <BBForm @submit.prevent @keydown.enter.prevent>
        <BBFormItem v-if="showsContentWidth">
          <label>Width (%)</label>
          <ApolloInput
            type="number"
            :model-value="widthFieldValue"
            style="width: 100%"
            @update:model-value="onWidthDraft"
            @change="commitWidth"
            @blur="commitWidth"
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
        <BBFormItem v-if="selectedCustomBlock.type === 'columns'" class="color-field">
          <label>Divider colour</label>
          <ApolloInputColor
            size="small"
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
        <BBFormItem v-if="showsTypography">
          <label>Size</label>
          <ApolloInput
            type="number"
            :model-value="propValue('fontSize', 16)"
            style="width: 100%"
            @update:model-value="patch({ fontSize: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsTypography && selectedCustomBlock.type !== 'button'" class="color-field">
          <label>Colour</label>
          <ApolloInputColor
            size="small"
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
            <ApolloButton native-type="button" size="sm" variant="secondary">Change Image</ApolloButton>
          </ApolloInputFile>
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
        <BBFormItem v-if="selectedCustomBlock.type === 'button'" class="color-field">
          <label>Button colour</label>
          <ApolloInputColor
            size="small"
            :model-value="propValue('backgroundColor', '#00152A')"
            @update:model-value="patch({ backgroundColor: $event })"
            @change="commitColor({ backgroundColor: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'button'" class="color-field">
          <label>Text colour</label>
          <ApolloInputColor
            size="small"
            :model-value="propValue('color', '#FFFFFF')"
            @update:model-value="patch({ color: $event })"
            @change="commitColor({ color: $event })"
          />
        </BBFormItem>
        <BBFormItem v-if="selectedCustomBlock.type === 'divider'" class="color-field">
          <label>Colour</label>
          <ApolloInputColor
            size="small"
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
        <ApolloButton native-type="button" variant="secondary" size="sm" @click="$emit('remove')">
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
        Width is a percent of the card. Click Buy now, email, or phone on the page to edit.
      </p>
      <p v-else-if="isSystemCopyBlock" class="inspector-help">
        Click this text on the page to edit. You can still change typography
        here.
      </p>
      <div v-if="showsFormatBar" class="inspector-row format-bar">
        <div class="inspector-label">Decoration</div>
        <div class="format-buttons">
          <button
            v-for="item in formatButtons"
            :key="'sys-' + item.command"
            type="button"
            class="format-btn"
            :class="{ active: Boolean(activeFormats[item.state]) }"
            :aria-label="item.label"
            :aria-pressed="Boolean(activeFormats[item.state])"
            @mousedown.prevent
            @click="$emit('format-inline', item.command)"
          >
            <component :is="item.tag">{{ item.char }}</component>
          </button>
        </div>
      </div>
      <div v-if="showsSystemAlign" class="inspector-row">
        <div class="inspector-label">{{ isCheckoutPackage ? 'Button Align' : 'Align' }}</div>
        <div class="format-buttons">
          <button
            v-for="item in alignChoices"
            :key="'sys-a-' + item.value"
            type="button"
            class="format-btn"
            :class="{ active: propValue('align', 'center') === item.value }"
            :aria-label="item.label"
            :aria-pressed="propValue('align', 'center') === item.value"
            @mousedown.prevent
            @click="patchAlign(item.value)"
          >
            <ApolloIcon :icon="item.icon" :size="16" />
          </button>
        </div>
      </div>
      <BBForm @submit.prevent @keydown.enter.prevent>
        <BBFormItem v-if="showsContentWidth">
          <label>Width (%)</label>
          <ApolloInput
            type="number"
            :model-value="widthFieldValue"
            style="width: 100%"
            @update:model-value="onWidthDraft"
            @change="commitWidth"
            @blur="commitWidth"
          />
        </BBFormItem>
        <BBFormItem v-if="isCheckoutPackage" class="color-field">
          <label>Button colour</label>
          <ApolloInputColor
            size="small"
            :model-value="settingValue('button_color', '#00152A')"
            @update:model-value="patchSetting('button_color', $event)"
            @change="commitSetting('button_color', $event)"
          />
        </BBFormItem>
        <BBFormItem v-if="showsSystemTypography">
          <label>Size</label>
          <ApolloInput
            type="number"
            :model-value="propValue('fontSize', systemFontSize)"
            style="width: 100%"
            @update:model-value="patch({ fontSize: Number($event) })"
          />
        </BBFormItem>
        <BBFormItem v-if="showsSystemTypography" class="color-field">
          <label>Colour</label>
          <ApolloInputColor
            size="small"
            :model-value="propValue('color', isCheckoutPackage ? '#FFFFFF' : '#00152A')"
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
import {
  isCustomBlockType,
  clampCardWidthPercent,
  clampSectionWidthPercent,
} from '@/utils/landingPageLayout';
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
    pairedSection: {
      type: Boolean,
      default: false,
    },
    activeFormats: {
      type: Object,
      default: () => ({
        bold: false,
        italic: false,
        underline: false,
        strikeThrough: false,
      }),
    },
  },
  data() {
    return {
      widthDraft: null,
    };
  },
  watch: {
    'selectedBlock.id'() {
      this.widthDraft = null;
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
        card: 'Card',
        section: 'Section',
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
      return Boolean(this.selectedSystemBlock);
    },
    showsContentWidth() {
      const type =
        this.selectedCustomBlock?.type || this.selectedSystemBlock?.type;
      return (
        type === 'heading' ||
        type === 'text' ||
        type === 'image' ||
        type === 'button' ||
        type === 'system.title' ||
        type === 'system.description' ||
        type === 'system.price' ||
        type === 'system.remaining' ||
        type === 'system.checkoutPackage'
      );
    },
    showsSystemTypography() {
      const type = this.selectedSystemBlock?.type;
      return (
        type === 'system.title' ||
        type === 'system.description' ||
        type === 'system.price' ||
        type === 'system.checkoutPackage'
      );
    },
    systemFontSize() {
      const type = this.selectedSystemBlock?.type;
      if (type === 'system.title') return 18;
      if (type === 'system.price') return 20;
      if (type === 'system.checkoutPackage') return 16;
      return 16;
    },
    showsText() {
      const type = this.selectedCustomBlock?.type;
      return type === 'heading' || type === 'text' || type === 'button';
    },
    showsTypography() {
      const type = this.selectedCustomBlock?.type;
      return type === 'heading' || type === 'text' || type === 'button';
    },
    isCardBlock() {
      return this.selectedCustomBlock?.type === 'card';
    },
    isSectionBlock() {
      return this.selectedCustomBlock?.type === 'section';
    },
    isLayoutBlock() {
      return this.isCardBlock || this.isSectionBlock;
    },
    widthFieldValue() {
      if (this.widthDraft != null) {
        return this.widthDraft;
      }
      return this.propValue('width', 100);
    },
    cardHeightFieldValue() {
      const raw = this.propValue('minHeight', 0);
      if (this.propValue('verticalAlign', 'top') === 'stretch') {
        const parsed = Number(raw);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          return 100;
        }
      }
      return raw;
    },
    canRemoveLayoutBlock() {
      return this.isLayoutBlock;
    },
    backgroundPositionChoices() {
      return [
        { label: 'Center', value: 'center center' },
        { label: 'Left', value: 'left center' },
        { label: 'Right', value: 'right center' },
        { label: 'Top', value: 'center top' },
        { label: 'Bottom', value: 'center bottom' },
      ];
    },
    showsFormatBar() {
      return (
        this.showsTypography ||
        this.showsText ||
        this.isSystemCopyBlock ||
        this.isCheckoutPackage
      );
    },
    formatButtons() {
      return [
        { command: 'bold', state: 'bold', label: 'Bold', char: 'B', tag: 'b' },
        { command: 'italic', state: 'italic', label: 'Italic', char: 'I', tag: 'i' },
        {
          command: 'underline',
          state: 'underline',
          label: 'Underline',
          char: 'U',
          tag: 'u',
        },
        {
          command: 'strikeThrough',
          state: 'strikeThrough',
          label: 'Strikethrough',
          char: 'S',
          tag: 's',
        },
      ];
    },
    alignChoices() {
      return [
        { label: 'Left', value: 'left', icon: 'text-align-left-2' },
        { label: 'Center', value: 'center', icon: 'text-align-center-2' },
        { label: 'Right', value: 'right', icon: 'text-align-right-2' },
      ];
    },
    verticalAlignChoices() {
      return [
        { label: 'Top', value: 'top', mark: 'top' },
        { label: 'Middle', value: 'middle', mark: 'middle' },
        { label: 'Bottom', value: 'bottom', mark: 'bottom' },
        { label: 'Stretch', value: 'stretch', mark: 'stretch' },
      ];
    },
    contentAlignChoices() {
      return [
        { label: 'Top', value: 'top', mark: 'top' },
        { label: 'Center', value: 'center', mark: 'middle' },
        { label: 'Bottom', value: 'bottom', mark: 'bottom' },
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
    patchAlign(align) {
      this.patch({ align, originLeft: null });
    },
    patchVerticalAlign(verticalAlign) {
      if (verticalAlign === 'stretch') {
        this.patch({ verticalAlign, minHeight: 100 });
        return;
      }
      this.patch({ verticalAlign });
    },
    onCardHeight(raw) {
      const minHeight = Math.min(100, Math.max(0, Number(raw)));
      const props = { minHeight };
      if (
        this.propValue('verticalAlign', 'top') === 'stretch' &&
        minHeight < 100
      ) {
        props.verticalAlign = 'top';
      }
      this.patch(props);
    },
    clampedWidthValue(raw) {
      if (this.isCardBlock) {
        return clampCardWidthPercent(raw);
      }
      if (this.isSectionBlock) {
        return clampSectionWidthPercent(raw, this.pairedSection);
      }
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? Math.min(100, Math.max(1, parsed)) : 1;
    },
    onWidthDraft(raw) {
      this.widthDraft = raw;
      if (raw === '' || raw == null) {
        return;
      }
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) {
        return;
      }
      this.patch({ width: this.clampedWidthValue(raw) });
    },
    commitWidth() {
      if (this.widthDraft == null) {
        return;
      }
      const raw = this.widthDraft;
      this.widthDraft = null;
      this.patch({ width: this.clampedWidthValue(raw) });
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
    uploadSectionImage(payload) {
      this.$emit('upload-image', { ...payload, prop: 'backgroundImage' });
    },
    onInspectorEnter(event) {
      const tag = event?.target?.tagName;
      if (tag === 'TEXTAREA' || tag === 'BUTTON') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.commitWidth();
      const active = document.activeElement;
      if (active && typeof active.blur === 'function' && active !== document.body) {
        active.blur();
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.inspector {
  min-width: 0;
}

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

.inspector :deep(.bb-form-item) {
  display: grid;
  grid-template-columns: 6.75rem minmax(0, 1fr);
  column-gap: 0.75rem;
  align-items: center;
}

.inspector :deep(.bb-form-item > label) {
  grid-column: 1;
  margin-bottom: 0;
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.25;
  color: #1d364b;
}

.inspector :deep(.bb-form-item > :not(label)) {
  grid-column: 2;
  min-width: 0;
  max-width: 100%;
}

.inspector :deep(.bb-form-item.image-field) {
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
}

.inspector :deep(.bb-form-item.image-field > label),
.inspector :deep(.bb-form-item.image-field > :not(label)) {
  grid-column: 1;
}

.inspector :deep(.bb-form-item.image-field > label) {
  margin-bottom: 0.5rem;
}

.inspector :deep(.bb-form-item.color-field > :not(label)) {
  min-width: 0;
  width: 100%;
}

.inspector :deep(xpl-input),
.inspector :deep(.xpl-input) {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.inspector :deep(.image-field-actions) {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.5rem;
  width: auto;
  max-width: 100%;
}

.inspector :deep(.image-field-actions xpl-input),
.inspector :deep(.image-field-actions .xpl-input) {
  display: inline-flex;
  width: auto;
  max-width: none;
  min-width: 0;
}

.inspector-row {
  display: grid;
  grid-template-columns: 6.75rem minmax(0, 1fr);
  column-gap: 0.75rem;
  align-items: center;
  margin-bottom: 1rem;
}

.inspector-label {
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.25;
  color: #1d364b;
}

.format-bar {
  margin-bottom: 1rem;
}

.format-buttons {
  display: flex;
  gap: 0.25rem;
}

.format-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid #d9e7f0;
  border-radius: 4px;
  background: #fff;
  color: #1d364b;
  cursor: pointer;
}

.format-btn:hover {
  border-color: #1589c2;
  background: #f3f9fc;
}

.format-btn.active {
  border-color: #1589c2;
  background: #e8f4fa;
  color: #0b6a99;
}

.align-mark {
  display: flex;
  flex-direction: column;
  width: 0.7rem;
  height: calc(100% - 4px);
  pointer-events: none;
}

.align-mark-bar {
  display: block;
  height: 1px;
  width: 100%;
  background: currentColor;
}

.align-mark--top {
  justify-content: flex-start;
}

.align-mark--middle {
  justify-content: center;
}

.align-mark--bottom {
  justify-content: flex-end;
}

.align-mark--stretch {
  justify-content: space-between;
}
</style>
