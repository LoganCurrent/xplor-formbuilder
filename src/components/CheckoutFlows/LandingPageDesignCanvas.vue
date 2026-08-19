<template>
  <div
    class="design-canvas"
    :style="{
      backgroundColor: chrome['key-page-color'] || '#f3f7f9',
      fontFamily: pageFontCss,
    }"
    @dragover.prevent="onBackgroundDragOver"
    @drop.prevent.stop="onBackgroundDrop"
    @click="onBackgroundClick"
  >
    <link
      v-for="href in googleFontHrefs"
      :key="href"
      rel="stylesheet"
      :href="href"
    />
    <header
      class="canvas-header"
      :style="{ backgroundColor: chrome['key-page-header-color'] || '#ffffff' }"
    >
      <img
        v-if="chrome['key-logo']"
        :src="chrome['key-logo']"
        :alt="settings.account_name || settings.name"
        :style="{ width: (chrome['key-logo-width'] || 200) + 'px' }"
      />
    </header>
    <div
      class="canvas-card"
      @dragover.prevent.capture="onCanvasPointer"
      @drop.prevent.stop="onCanvasDropEvent"
      @mousemove="onCanvasPointer"
    >
      <div
        v-for="row in canvasRows"
        :key="row.block.id"
        class="canvas-row"
        :class="{ 'row-dragging': hideDragSource && draggingBlockId === row.block.id }"
      >
        <div
          class="insert-gap"
          :class="{ open: isGapOpen(row.gapId) }"
          @click.stop="onDropZoneClick(row.gapId)"
        >
          <div class="insert-gap-inner">
            <LandingPageInsertGhost
              v-if="isGapOpen(row.gapId)"
              :type="ghostType"
              :block="draggingBlock"
              :settings="settings"
              :formatted-price="formattedPrice"
              :page-font="pageFontLabel"
            />
          </div>
        </div>
        <div
          class="block-shell"
          :class="{
            locked: row.block.locked,
            editing: isEditing(row.block),
            dragging: draggingBlockId === row.block.id,
          }"
          :data-block-id="row.block.id"
          :style="alignStyle(row.block)"
          :draggable="canDragBlock(row.block)"
          @dragstart="onBlockDragStart($event, row.block)"
          @dragend="onBlockDragEnd($event)"
          @click.stop="$emit('select', row.block.id)"
        >
          <button
            v-if="showsRemoveButton(row.block)"
            type="button"
            class="block-remove"
            aria-label="Remove component"
            draggable="false"
            @click.stop="onRemoveBlock(row.block.id)"
            @mousedown.stop
            @dragstart.stop.prevent
          >
            ×
          </button>
          <div
            v-if="
              row.block.type === 'system.title' && isEditingSetting('name')
            "
            data-inline-editor
            class="name editable-copy"
            :style="textStyle(row.block, { fontSize: 18, fontWeight: 600 })"
            contenteditable="true"
            @blur="commitSettingEdit('name', $event)"
            @keydown="onSettingKeydown('name', $event)"
          ></div>
          <div
            v-else-if="row.block.type === 'system.title'"
            class="name editable-copy"
            :style="textStyle(row.block, { fontSize: 18, fontWeight: 600 })"
            @click.stop="onSettingClick('name', row.block, $event)"
            v-html="settingHtml('name', 'Title')"
          ></div>
          <div
            v-else-if="
              row.block.type === 'system.description' &&
              isEditingSetting('description')
            "
            data-inline-editor
            class="description editable-copy"
            :style="textStyle(row.block, { fontSize: 16 })"
            contenteditable="true"
            @blur="commitSettingEdit('description', $event)"
            @keydown="onSettingKeydown('description', $event)"
          ></div>
          <div
            v-else-if="row.block.type === 'system.description'"
            class="description editable-copy"
            :style="textStyle(row.block, { fontSize: 16 })"
            @click.stop="onSettingClick('description', row.block, $event)"
            v-html="settingHtml('description', 'Description')"
          ></div>
          <div
            v-else-if="row.block.type === 'system.price'"
            class="pricing locked-copy"
            :style="textStyle(row.block, { fontSize: 20, fontWeight: 600 })"
          >
            {{ formattedPrice }}
          </div>
          <div
            v-else-if="row.block.type === 'system.remaining'"
            class="remaining locked-copy"
            :class="{ muted: !settings.globalLimit }"
          >
            {{
              settings.globalLimit
                ? 'Limited availability'
                : 'Remaining (hidden until a limit is set)'
            }}
          </div>
          <div v-else-if="row.block.type === 'system.checkoutPackage'">
            <div
              class="cta editable-copy"
              :style="checkoutButtonStyle(row.block)"
              @click.stop="onSettingClick('button_text', row.block, $event)"
            >
              <span
                v-if="isEditingSetting('button_text')"
                data-inline-editor
                contenteditable="true"
                @blur="commitSettingEdit('button_text', $event)"
                @keydown="onSettingKeydown('button_text', $event)"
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
                @blur="commitSettingEdit('email', $event)"
                @keydown="onSettingKeydown('email', $event)"
              >{{ settingDisplay('email', '') }}</span>
              <span
                v-else
                class="contact-value editable-copy"
                :class="{ placeholder: !settings.email }"
                @click.stop="onSettingClick('email', row.block, $event)"
              >{{ settings.email || 'Add email' }}</span>
              or call us at
              <span
                v-if="isEditingSetting('phone')"
                data-inline-editor
                class="contact-value editable-copy"
                contenteditable="true"
                @blur="commitSettingEdit('phone', $event)"
                @keydown="onSettingKeydown('phone', $event)"
              >{{ settingDisplay('phone', '') }}</span>
              <span
                v-else
                class="contact-value editable-copy"
                :class="{ placeholder: !settings.phone }"
                @click.stop="onSettingClick('phone', row.block, $event)"
              >{{ settings.phone || 'Add phone' }}</span>
            </div>
          </div>
          <h2
            v-else-if="row.block.type === 'heading' && isEditing(row.block)"
            data-inline-editor
            class="custom-heading editable-copy"
            :style="textStyle(row.block, { fontSize: 24, fontWeight: 600 })"
            contenteditable="true"
            @blur="commitEdit(row.block, $event)"
            @keydown="onEditorKeydown(row.block, $event)"
          ></h2>
          <h2
            v-else-if="row.block.type === 'heading'"
            class="custom-heading editable-copy"
            :style="textStyle(row.block, { fontSize: 24, fontWeight: 600 })"
            @click.stop="onEditableClick(row.block, $event)"
            v-html="inlineHtml(row.block, 'Heading')"
          ></h2>
          <p
            v-else-if="row.block.type === 'text' && isEditing(row.block)"
            data-inline-editor
            class="custom-text editable-copy"
            :style="textStyle(row.block, { fontSize: 16 })"
            contenteditable="true"
            @blur="commitEdit(row.block, $event)"
            @keydown="onEditorKeydown(row.block, $event)"
          ></p>
          <p
            v-else-if="row.block.type === 'text'"
            class="custom-text editable-copy"
            :style="textStyle(row.block, { fontSize: 16 })"
            @click.stop="onEditableClick(row.block, $event)"
            v-html="inlineHtml(row.block, 'Add your text here')"
          ></p>
          <img
            v-else-if="row.block.type === 'image' && prop(row.block, 'src', '')"
            class="custom-image"
            draggable="false"
            :src="prop(row.block, 'src', '')"
            :alt="prop(row.block, 'alt', '')"
            :style="imageStyle(row.block)"
          />
          <div
            v-else-if="row.block.type === 'image'"
            class="image-placeholder"
            :style="imageStyle(row.block)"
          >
            Image
          </div>
          <div
            v-else-if="row.block.type === 'button'"
            class="custom-button editable-copy"
            :style="buttonStyle(row.block)"
            @click.stop="onEditableClick(row.block, $event)"
          >
            <span
              v-if="isEditing(row.block)"
              data-inline-editor
              contenteditable="true"
              @blur="commitEdit(row.block, $event)"
              @keydown="onEditorKeydown(row.block, $event)"
            ></span>
            <span v-else v-html="inlineHtml(row.block, 'Click here')"></span>
          </div>
          <hr
            v-else-if="row.block.type === 'divider'"
            class="custom-divider"
            :style="{
              borderTopWidth: prop(row.block, 'thickness', 1) + 'px',
              borderTopColor: prop(row.block, 'color', '#D9E7F0'),
              ...imageMargins(row.block),
            }"
          />
          <div
            v-else-if="row.block.type === 'columns'"
            class="columns-grid"
            :style="columnsGridStyle(row.block)"
            @dragover.prevent="onColumnsGridPointer"
            @drop.prevent="onColumnsGridDrop"
          >
            <template
              v-for="(colBlocks, colIndex) in columnLists(row.block)"
              :key="row.block.id + '-' + colIndex"
            >
              <div
                v-if="colIndex > 0"
                class="column-divider"
                :style="columnDividerStyle(row.block)"
              />
              <div
                class="column-cell"
                :class="{
                  empty: !colBlocks.length,
                  'drop-target': isColumnCellTarget(row.block.id, colIndex),
                }"
                data-column-drop
                :data-parent-id="row.block.id"
                :data-column-index="colIndex"
                @dragover.prevent.stop="
                  onColumnPointer($event, row.block.id, colIndex)
                "
                @drop.prevent.stop="onColumnDrop($event, row.block.id, colIndex)"
                @click="onColumnCellClick($event, row.block.id, colIndex)"
              >
              <div
                v-for="colRow in columnRows(colBlocks)"
                :key="colRow.block.id"
                class="canvas-row"
                :class="{
                  'row-dragging':
                    hideDragSource && draggingBlockId === colRow.block.id,
                }"
              >
                <div
                  class="insert-gap"
                  :class="{
                    open: isColumnGapOpen(
                      row.block.id,
                      colIndex,
                      colRow.gapId
                    ),
                  }"
                  @click.stop="
                    onColumnGapClick(row.block.id, colIndex, colRow.gapId)
                  "
                >
                  <div class="insert-gap-inner">
                    <LandingPageInsertGhost
                      v-if="
                        isColumnGapOpen(row.block.id, colIndex, colRow.gapId)
                      "
                      :type="ghostType"
                      :block="draggingBlock"
                      :settings="settings"
                      :formatted-price="formattedPrice"
                      :page-font="pageFontLabel"
                    />
                  </div>
                </div>
                <div
                  class="block-shell"
                  :class="{
                    editing: isEditing(colRow.block),
                    dragging: draggingBlockId === colRow.block.id,
                  }"
                  :data-col-block-id="colRow.block.id"
                  :style="alignStyle(colRow.block)"
                  :draggable="!isEditing(colRow.block)"
                  @dragstart.stop="onBlockDragStart($event, colRow.block)"
                  @dragend="onBlockDragEnd($event)"
                  @click.stop="$emit('select', colRow.block.id)"
                >
                  <button
                    v-if="showsRemoveButton(colRow.block)"
                    type="button"
                    class="block-remove"
                    aria-label="Remove component"
                    draggable="false"
                    @click.stop="onRemoveBlock(colRow.block.id)"
                    @mousedown.stop
                    @dragstart.stop.prevent
                  >
                    x
                  </button>
                  <LandingPageCanvasLeaf
                    :block="colRow.block"
                    :editing="isEditing(colRow.block)"
                    :settings="settings"
                    :formatted-price="formattedPrice"
                    :editing-setting-key="editingSettingKey"
                    :page-font="pageFontLabel"
                    :preview-font-family="previewFontFamily"
                    :preview-block-id="previewBlockId"
                    @editable-click="onEditableClick(colRow.block, $event)"
                    @commit-edit="commitEdit(colRow.block, $event)"
                    @editor-keydown="onEditorKeydown(colRow.block, $event)"
                    @setting-click="
                      (key, event) => onSettingClick(key, colRow.block, event)
                    "
                    @commit-setting="commitSettingEdit"
                    @setting-keydown="onSettingKeydown"
                  />
                </div>
              </div>
              <div
                class="insert-gap"
                :class="{
                  open: isColumnGapOpen(
                    row.block.id,
                    colIndex,
                    columnTrailingId(colBlocks)
                  ),
                }"
                @click.stop="
                  onColumnGapClick(
                    row.block.id,
                    colIndex,
                    columnTrailingId(colBlocks)
                  )
                "
              >
                <div class="insert-gap-inner">
                  <LandingPageInsertGhost
                    v-if="
                      isColumnGapOpen(
                        row.block.id,
                        colIndex,
                        columnTrailingId(colBlocks)
                      )
                    "
                    :type="ghostType"
                    :block="draggingBlock"
                    :settings="settings"
                    :formatted-price="formattedPrice"
                    :page-font="pageFontLabel"
                  />
                </div>
              </div>
            </div>
            </template>
          </div>
        </div>
      </div>
      <div
        class="insert-gap"
        :class="{ open: isGapOpen(trailingGapId) }"
        @click.stop="onDropZoneClick(trailingGapId)"
      >
        <div class="insert-gap-inner">
          <LandingPageInsertGhost
            v-if="isGapOpen(trailingGapId)"
            :type="ghostType"
            :block="draggingBlock"
            :settings="settings"
            :formatted-price="formattedPrice"
            :page-font="pageFontLabel"
          />
        </div>
      </div>
    </div>
    <LandingPageDragPreview
      :active="isDragPreviewActive"
      :label="dragPreviewLabel"
    />
  </div>
</template>
<script>
import {
  canDropInColumn,
  findBlock,
  isCustomBlockType,
  isEmptyEditableText,
  nearestDropSlot,
  paddingStyleFromBlock,
  plainTextFromHtml,
  sanitizeInlineHtml,
  spacingStyleFromBlock,
} from '@/utils/landingPageLayout';
import {
  cssFontFamily,
  googleFontHref,
  pageFontLabel,
} from '@/utils/landingPageFonts';
import LandingPageCanvasLeaf from '@/components/CheckoutFlows/LandingPageCanvasLeaf.vue';
import LandingPageInsertGhost from '@/components/CheckoutFlows/LandingPageInsertGhost.vue';
import LandingPageDragPreview from '@/components/CheckoutFlows/LandingPageDragPreview.vue';

const BLOCK_TYPE_LABELS = {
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

export default {
  name: 'LandingPageDesignCanvas',
  components: {
    LandingPageCanvasLeaf,
    LandingPageInsertGhost,
    LandingPageDragPreview,
  },
  props: {
    layout: {
      type: Object,
      required: true,
    },
    checkoutflow: {
      type: Object,
      required: true,
    },
    chrome: {
      type: Object,
      default: () => ({}),
    },
    selectedBlockId: {
      type: String,
      default: null,
    },
    armedType: {
      type: String,
      default: null,
    },
    draggingType: {
      type: String,
      default: null,
    },
    pageCopy: {
      type: Object,
      default: () => ({}),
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
  data() {
    return {
      activeAfterId: undefined,
      editingBlockId: null,
      editingSettingKey: null,
      draggingBlockId: null,
      activeColumnDrop: null,
      hideDragSource: false,
      droppedOnCanvas: false,
      justDragged: false,
      hideDragTimer: null,
      lastDropPoint: null,
      activeFormats: {
        bold: false,
        italic: false,
        underline: false,
        strikeThrough: false,
      },
    };
  },
  computed: {
    settings() {
      return {
        ...(this.checkoutflow.settings || {}),
        ...this.pageCopy,
      };
    },
    draggingBlock() {
      if (!this.draggingBlockId) {
        return null;
      }
      return findBlock(this.layout, this.draggingBlockId);
    },
    isDropArmed() {
      return Boolean(
        this.armedType || this.draggingType || this.draggingBlockId
      );
    },
    ghostType() {
      return this.draggingBlock?.type || this.draggingType || this.armedType;
    },
    isDragPreviewActive() {
      return Boolean(this.draggingType || this.draggingBlockId);
    },
    dragPreviewLabel() {
      const typeLabel = BLOCK_TYPE_LABELS[this.ghostType] || 'Component';
      const block = this.draggingBlock;
      let raw = block && block.props && block.props.text;
      if (block?.type === 'system.title') {
        raw = this.settings.name;
      } else if (block?.type === 'system.description') {
        raw = this.settings.description;
      }
      const trimmed = plainTextFromHtml(raw)
        .replace(/\s+/g, ' ')
        .trim();
      if (!trimmed) {
        return typeLabel;
      }
      return trimmed.length > 28 ? `${trimmed.slice(0, 27)}…` : trimmed;
    },
    canvasRows() {
      const blocks = this.layout.blocks || [];
      const rows = [];
      let gapId = null;
      for (const block of blocks) {
        rows.push({ gapId, block });
        gapId = block.id;
      }
      return rows;
    },
    trailingGapId() {
      const blocks = this.layout.blocks || [];
      return blocks.length ? blocks[blocks.length - 1].id : null;
    },
    formattedPrice() {
      const product = this.settings.product || {};
      const raw = product.price;
      if (raw == null || raw === '') {
        return '$XXX';
      }
      const amount = Number(raw);
      if (!Number.isFinite(amount)) {
        return '$XXX';
      }
      try {
        return amount.toLocaleString(undefined, {
          style: 'currency',
          currency: this.settings.currency || 'USD',
        });
      } catch {
        return `$${amount.toFixed(2)}`;
      }
    },
    pageFontLabel() {
      if (this.previewFontFamily && !this.previewBlockId) {
        return this.previewFontFamily;
      }
      return pageFontLabel(this.chrome);
    },
    pageFontCss() {
      return cssFontFamily(this.pageFontLabel);
    },
    googleFontHrefs() {
      const labels = new Set([this.pageFontLabel]);
      if (this.previewFontFamily) {
        labels.add(this.previewFontFamily);
      }
      const walk = (blocks) => {
        (blocks || []).forEach((block) => {
          const family = block.props && block.props.fontFamily;
          if (family) {
            labels.add(family);
          }
          (block.columns || []).forEach(walk);
        });
      };
      walk(this.layout.blocks);
      return [...labels]
        .map((label) => googleFontHref(label))
        .filter(Boolean);
    },
  },
  watch: {
    isDropArmed(value) {
      if (value) {
        window.addEventListener('dragover', this.onGlobalDragOver, true);
        return;
      }
      window.removeEventListener('dragover', this.onGlobalDragOver, true);
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
    },
    selectedBlockId: 'syncActiveFormats',
    editingBlockId: 'syncActiveFormats',
    pageCopy: 'syncActiveFormats',
  },
  mounted() {
    document.addEventListener('selectionchange', this.syncActiveFormats);
    window.addEventListener('keydown', this.onDeleteShortcut);
    this.syncActiveFormats();
  },
  beforeUnmount() {
    document.removeEventListener('selectionchange', this.syncActiveFormats);
    window.removeEventListener('keydown', this.onDeleteShortcut);
    window.removeEventListener('dragover', this.onGlobalDragOver, true);
  },
  methods: {
    isGapOpen(gapId) {
      return (
        this.isDropArmed &&
        !this.activeColumnDrop &&
        this.activeAfterId === gapId
      );
    },
    isColumnGapOpen(parentId, columnIndex, afterId) {
      return (
        this.isDropArmed &&
        this.activeColumnDrop &&
        this.activeColumnDrop.parentId === parentId &&
        this.activeColumnDrop.columnIndex === columnIndex &&
        this.activeColumnDrop.afterId === afterId
      );
    },
    isColumnCellTarget(parentId, columnIndex) {
      return (
        this.isDropArmed &&
        this.activeColumnDrop &&
        this.activeColumnDrop.parentId === parentId &&
        this.activeColumnDrop.columnIndex === columnIndex
      );
    },
    columnLists(block) {
      const count = Number(this.prop(block, 'count', 2)) === 3 ? 3 : 2;
      const source = Array.isArray(block.columns) ? block.columns : [];
      const lists = [];
      for (let index = 0; index < count; index += 1) {
        lists.push(Array.isArray(source[index]) ? source[index] : []);
      }
      return lists;
    },
    columnRows(colBlocks) {
      const rows = [];
      let gapId = null;
      for (const block of colBlocks || []) {
        rows.push({ gapId, block });
        gapId = block.id;
      }
      return rows;
    },
    columnTrailingId(colBlocks) {
      if (!colBlocks || !colBlocks.length) {
        return null;
      }
      return colBlocks[colBlocks.length - 1].id;
    },
    columnsGridStyle(block) {
      const count = Number(this.prop(block, 'count', 2)) === 3 ? 3 : 2;
      const gap = Number(this.prop(block, 'gap', 16));
      return {
        display: 'grid',
        gridTemplateColumns:
          count === 3 ? '1fr auto 1fr auto 1fr' : '1fr auto 1fr',
        columnGap: `${gap}px`,
        alignItems: 'stretch',
        width: '100%',
      };
    },
    columnDividerStyle(block) {
      return {
        width: `${this.prop(block, 'dividerThickness', 1)}px`,
        backgroundColor: this.prop(block, 'dividerColor', '#D9E7F0'),
        alignSelf: 'stretch',
      };
    },
    isEditing(block) {
      if (this.editingBlockId === block.id) {
        return true;
      }
      if (block.type === 'system.checkoutPackage') {
        return ['button_text', 'email', 'phone'].includes(
          this.editingSettingKey
        );
      }
      return false;
    },
    isEditingSetting(key) {
      return this.editingSettingKey === key;
    },
    isInlineEditable(type) {
      return type === 'heading' || type === 'text' || type === 'button';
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
    prop(block, key, fallback) {
      const value = block.props && block.props[key];
      return value == null || value === '' ? fallback : value;
    },
    inlineHtml(block, fallback) {
      const value = block.props && block.props.text;
      if (value == null || value === '') {
        return fallback;
      }
      return sanitizeInlineHtml(value);
    },
    blockAlign(block) {
      const align = this.prop(block, 'align', 'center');
      if (align === 'left' || align === 'right') {
        return align;
      }
      return 'center';
    },
    alignStyle(block) {
      const spacing = spacingStyleFromBlock(block);
      if (block.type === 'system.checkoutPackage') {
        return spacing;
      }
      return {
        textAlign: this.blockAlign(block),
        ...spacing,
      };
    },
    imageMargins(block) {
      const align = this.blockAlign(block);
      if (align === 'left') {
        return { marginLeft: 0, marginRight: 'auto' };
      }
      if (align === 'right') {
        return { marginLeft: 'auto', marginRight: 0 };
      }
      return { marginLeft: 'auto', marginRight: 'auto' };
    },
    imageStyle(block) {
      return {
        width: this.prop(block, 'width', 100) + '%',
        ...this.imageMargins(block),
      };
    },
    buttonStyle(block) {
      return {
        backgroundColor: this.prop(block, 'backgroundColor', '#00152A'),
        color: this.prop(block, 'color', '#FFFFFF'),
        ...paddingStyleFromBlock(block),
      };
    },
    checkoutButtonStyle(block) {
      return {
        backgroundColor: this.settings.button_color || '#00152A',
        borderColor: this.settings.button_color || '#00152A',
        ...paddingStyleFromBlock(block),
      };
    },
    resolvedFontFamily(block) {
      if (this.previewBlockId === block.id && this.previewFontFamily) {
        return this.previewFontFamily;
      }
      return this.prop(block, 'fontFamily', this.pageFontLabel);
    },
    textStyle(block, defaults) {
      return {
        fontSize: `${this.prop(block, 'fontSize', defaults.fontSize)}px`,
        color: this.prop(block, 'color', '#00152A'),
        fontFamily: cssFontFamily(this.resolvedFontFamily(block)),
        fontWeight: this.prop(block, 'fontWeight', defaults.fontWeight || 400),
        textAlign: this.blockAlign(block),
      };
    },
    canRemoveBlock(block) {
      return Boolean(block && isCustomBlockType(block.type));
    },
    showsRemoveButton(block) {
      return (
        this.canRemoveBlock(block) &&
        this.selectedBlockId === block.id &&
        this.draggingBlockId !== block.id
      );
    },
    onRemoveBlock(id) {
      this.$emit('remove-block', id);
    },
    isTypingTarget(event) {
      const path =
        typeof event?.composedPath === 'function'
          ? event.composedPath()
          : [event?.target];
      for (const node of path) {
        if (!node || node.nodeType !== 1) {
          continue;
        }
        const tag = node.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          return true;
        }
        if (node.isContentEditable || node.getAttribute?.('contenteditable') === 'true') {
          return true;
        }
        if (node.hasAttribute?.('data-inline-editor')) {
          return true;
        }
      }
      const el = event?.target;
      if (!el || typeof el.closest !== 'function') {
        return false;
      }
      return Boolean(
        el.closest(
          'input, textarea, select, [contenteditable="true"], [data-inline-editor], xpl-input, .xpl-input'
        )
      );
    },
    onDeleteShortcut(event) {
      if (event.key !== 'Backspace' && event.key !== 'Delete') {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (this.editingBlockId || this.isTypingTarget(event)) {
        return;
      }
      const block = findBlock(this.layout, this.selectedBlockId);
      if (!this.canRemoveBlock(block)) {
        return;
      }
      event.preventDefault();
      this.onRemoveBlock(block.id);
    },
    canDragBlock(block) {
      if (this.isEditing(block)) {
        return false;
      }
      const draggingOther =
        (this.draggingBlockId && this.draggingBlockId !== block.id) ||
        this.draggingType ||
        this.armedType;
      if (draggingOther && block.type === 'columns') {
        return false;
      }
      return true;
    },
    onGlobalDragOver(event) {
      if (!this.isDropArmed || typeof event?.clientY !== 'number') {
        return;
      }
      this.lastDropPoint = { x: event.clientX, y: event.clientY };
      this.updateDropTargetFromPoint(event);
    },
    measuredShells(selector, idAttr) {
      const nodes = [...(this.$el?.querySelectorAll?.(selector) || [])];
      const measured = [];
      nodes.forEach((el) => {
        const id = el.getAttribute(idAttr);
        if (!id || id === this.draggingBlockId) {
          return;
        }
        const rect = el.getBoundingClientRect();
        if (!rect || rect.height <= 0) {
          return;
        }
        measured.push({
          id,
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
        });
      });
      return measured;
    },
    slotsFromShells(shells, extras) {
      if (!shells.length) {
        return [];
      }
      const midX = (shells[0].left + shells[0].right) / 2;
      const slots = [
        { afterId: null, x: midX, y: shells[0].top, ...extras },
      ];
      shells.forEach((shell, index) => {
        const next = shells[index + 1];
        const y = next ? (shell.bottom + next.top) / 2 : shell.bottom;
        slots.push({ afterId: shell.id, x: midX, y, ...extras });
      });
      return slots;
    },
    topLevelDropSlots() {
      return this.slotsFromShells(
        this.measuredShells('[data-block-id]', 'data-block-id'),
        {}
      );
    },
    columnSlotsForCell(cell) {
      if (!cell) {
        return [];
      }
      const parentId = cell.getAttribute('data-parent-id');
      const columnIndex = Number(cell.getAttribute('data-column-index'));
      const extras = { parentId, columnIndex };
      const inner = this.measuredShells(
        `[data-parent-id="${parentId}"][data-column-index="${columnIndex}"] [data-col-block-id]`,
        'data-col-block-id'
      );
      if (inner.length) {
        return this.slotsFromShells(inner, extras);
      }
      const rect = cell.getBoundingClientRect();
      return [
        {
          afterId: null,
          x: (rect.left + rect.right) / 2,
          y: rect.top + Math.min(12, rect.height / 2),
          ...extras,
        },
      ];
    },
    columnCellAtPoint(clientX, clientY) {
      const cells = [...(this.$el?.querySelectorAll?.('[data-column-drop]') || [])];
      return (
        cells.find((cell) => {
          const rect = cell.getBoundingClientRect();
          return (
            clientX >= rect.left &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom
          );
        }) || null
      );
    },
    resolveDropTarget(clientX, clientY) {
      const card = this.$el?.querySelector?.('.canvas-card');
      const cardRect = card?.getBoundingClientRect?.();
      if (cardRect?.height) {
        if (clientY < cardRect.top) {
          return { afterId: null };
        }
        if (clientY > cardRect.bottom) {
          return { afterId: this.trailingGapId };
        }
      }
      const slots = this.topLevelDropSlots();
      const cell =
        canDropInColumn(this.ghostType) &&
        this.columnCellAtPoint(clientX, clientY);
      if (cell) {
        slots.push(...this.columnSlotsForCell(cell));
      }
      return (
        nearestDropSlot(slots, clientX, clientY) || {
          afterId: this.afterIdAtPoint(clientY),
        }
      );
    },
    applyDropTarget(target) {
      if (target?.parentId != null) {
        this.activeAfterId = undefined;
        this.activeColumnDrop = {
          parentId: target.parentId,
          columnIndex: target.columnIndex,
          afterId: target.afterId,
        };
        return;
      }
      this.activeColumnDrop = null;
      this.activeAfterId = target ? target.afterId : null;
    },
    emitResolvedDrop(event, target) {
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      const payload = {
        afterId: target?.afterId ?? null,
      };
      if (target?.parentId != null) {
        payload.parentId = target.parentId;
        payload.columnIndex = target.columnIndex;
      }
      if (this.draggingBlockId) {
        payload.id = this.draggingBlockId;
        this.draggingBlockId = null;
        this.hideDragSource = false;
        this.$emit('move', payload);
        return;
      }
      payload.type =
        this.draggingType || event.dataTransfer?.getData('text/plain');
      this.$emit('drop', payload);
    },
    afterIdAtPoint(clientY) {
      const shells = this.$el?.querySelectorAll?.('[data-block-id]') || [];
      let afterId = null;
      for (const el of shells) {
        const id = el.getAttribute('data-block-id');
        const block = (this.layout.blocks || []).find((item) => item.id === id);
        if (!block || block.id === this.draggingBlockId) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (clientY >= rect.top + rect.height / 2) {
          afterId = id;
        } else {
          break;
        }
      }
      return afterId;
    },
    updateDropTargetFromPoint(event) {
      if (!this.isDropArmed || typeof event?.clientY !== 'number') {
        return;
      }
      this.lastDropPoint = { x: event.clientX, y: event.clientY };
      this.applyDropTarget(
        this.resolveDropTarget(event.clientX, event.clientY)
      );
    },
    onCanvasPointer(event) {
      this.updateDropTargetFromPoint(event);
    },
    onCanvasDropEvent(event) {
      this.droppedOnCanvas = true;
      if (typeof event?.clientY === 'number') {
        this.lastDropPoint = { x: event.clientX, y: event.clientY };
        this.emitResolvedDrop(
          event,
          this.resolveDropTarget(event.clientX, event.clientY)
        );
        return;
      }
      const column = this.columnDropFromPoint(event) || this.activeColumnDrop;
      if (column && canDropInColumn(this.ghostType)) {
        const afterId =
          this.activeColumnDrop &&
          this.activeColumnDrop.parentId === column.parentId &&
          this.activeColumnDrop.columnIndex === column.columnIndex
            ? this.activeColumnDrop.afterId
            : this.afterIdInColumn(
                column.parentId,
                column.columnIndex,
                event.clientY
              );
        this.emitResolvedDrop(event, {
          afterId,
          parentId: column.parentId,
          columnIndex: column.columnIndex,
        });
        return;
      }
      const afterId =
        this.activeAfterId !== undefined
          ? this.activeAfterId
          : this.afterIdAtPoint(event.clientY);
      this.emitResolvedDrop(event, { afterId });
    },
    onDrop(event, afterId) {
      this.droppedOnCanvas = true;
      this.activeColumnDrop = null;
      if (this.draggingBlockId) {
        const id = this.draggingBlockId;
        this.draggingBlockId = null;
        this.hideDragSource = false;
        this.activeAfterId = undefined;
        this.$emit('move', { id, afterId });
        return;
      }
      const type =
        this.draggingType || event.dataTransfer.getData('text/plain');
      this.activeAfterId = undefined;
      this.$emit('drop', { afterId, type });
    },
    onDropZoneClick(afterId) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      this.$emit('drop', { afterId, type: this.armedType });
    },
    columnDropFromPoint(event) {
      const cell = event.target?.closest?.('[data-column-drop]');
      if (cell) {
        return {
          parentId: cell.getAttribute('data-parent-id'),
          columnIndex: Number(cell.getAttribute('data-column-index')),
        };
      }
      const grid = event.target?.closest?.('.columns-grid');
      if (!grid || typeof event.clientX !== 'number') {
        return null;
      }
      const cells = [...(grid.querySelectorAll?.('[data-column-drop]') || [])];
      if (!cells.length) {
        return null;
      }
      let best = cells[0];
      let bestDist = Infinity;
      cells.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const mid = (rect.left + rect.right) / 2;
        const dist = Math.abs(event.clientX - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = el;
        }
      });
      return {
        parentId: best.getAttribute('data-parent-id'),
        columnIndex: Number(best.getAttribute('data-column-index')),
      };
    },
    onColumnsGridPointer(event) {
      const column = this.columnDropFromPoint(event);
      if (!column) {
        return;
      }
      this.onColumnPointer(event, column.parentId, column.columnIndex);
    },
    onColumnsGridDrop(event) {
      const column = this.columnDropFromPoint(event);
      if (!column) {
        return;
      }
      this.onColumnDrop(event, column.parentId, column.columnIndex);
    },
    onColumnCellClick(event, parentId, columnIndex) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      event.stopPropagation();
      this.activeColumnDrop = null;
      this.activeAfterId = undefined;
      this.$emit('drop', {
        afterId: this.afterIdInColumn(parentId, columnIndex, event.clientY),
        type: this.armedType,
        parentId,
        columnIndex,
      });
    },
    afterIdInColumn(parentId, columnIndex, clientY) {
      const selector = `[data-parent-id="${parentId}"][data-column-index="${columnIndex}"] [data-col-block-id]`;
      const shells = this.$el?.querySelectorAll?.(selector) || [];
      let afterId = null;
      for (const el of shells) {
        const id = el.getAttribute('data-col-block-id');
        if (!id || id === this.draggingBlockId) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (clientY >= rect.top + rect.height / 2) {
          afterId = id;
        } else {
          break;
        }
      }
      return afterId;
    },
    onColumnPointer(event, parentId, columnIndex) {
      if (!this.isDropArmed || !canDropInColumn(this.ghostType)) {
        this.activeColumnDrop = null;
        return;
      }
      event.stopPropagation();
      this.activeAfterId = undefined;
      this.activeColumnDrop = {
        parentId,
        columnIndex,
        afterId: this.afterIdInColumn(parentId, columnIndex, event.clientY),
      };
    },
    onColumnDrop(event, parentId, columnIndex) {
      event.stopPropagation();
      this.droppedOnCanvas = true;
      const type =
        this.ghostType ||
        event.dataTransfer?.getData('application/x-bb-block-type');
      if (!canDropInColumn(type)) {
        if (typeof event?.clientY === 'number') {
          this.emitResolvedDrop(
            event,
            this.resolveDropTarget(event.clientX, event.clientY)
          );
          return;
        }
        this.emitResolvedDrop(event, {
          afterId:
            this.activeAfterId !== undefined
              ? this.activeAfterId
              : this.afterIdAtPoint(event.clientY),
        });
        return;
      }
      const afterId =
        this.activeColumnDrop &&
        this.activeColumnDrop.parentId === parentId &&
        this.activeColumnDrop.columnIndex === columnIndex
          ? this.activeColumnDrop.afterId
          : this.afterIdInColumn(parentId, columnIndex, event.clientY);
      this.emitResolvedDrop(event, { afterId, parentId, columnIndex });
    },
    onColumnGapClick(parentId, columnIndex, afterId) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      if (!canDropInColumn(this.armedType)) {
        return;
      }
      this.activeColumnDrop = null;
      this.$emit('drop', {
        afterId,
        type: this.armedType,
        parentId,
        columnIndex,
      });
    },
    hideNativeDragImage(event) {
      if (typeof event.dataTransfer?.setDragImage !== 'function') {
        return;
      }
      const node = document.createElement('div');
      node.style.cssText =
        'position:absolute;top:-9999px;width:1px;height:1px;overflow:hidden;';
      document.body.appendChild(node);
      try {
        event.dataTransfer.setDragImage(node, 0, 0);
      } catch {
        // jsdom does not implement setDragImage
      }
      window.setTimeout(() => {
        node.remove();
      }, 0);
    },
    onBlockDragStart(event, block) {
      if (this.isEditing(block)) {
        event.preventDefault();
        return;
      }
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', block.id);
      event.dataTransfer.setData('application/x-bb-block-type', block.type);
      this.hideNativeDragImage(event);
      this.droppedOnCanvas = false;
      this.hideDragSource = false;
      this.draggingBlockId = block.id;
      this.justDragged = true;
      this.hideDragTimer = window.setTimeout(() => {
        this.hideDragSource = true;
      }, 0);
    },
    onBlockDragEnd() {
      if (this.hideDragTimer) {
        clearTimeout(this.hideDragTimer);
        this.hideDragTimer = null;
      }
      const pendingId =
        !this.droppedOnCanvas && this.draggingBlockId && this.lastDropPoint
          ? this.draggingBlockId
          : null;
      const point = this.lastDropPoint;
      if (pendingId && point) {
        const target = this.resolveDropTarget(point.x, point.y);
        this.droppedOnCanvas = true;
        this.emitResolvedDrop({ dataTransfer: { getData: () => pendingId } }, {
          ...target,
        });
      } else {
        this.draggingBlockId = null;
        this.hideDragSource = false;
        this.activeAfterId = undefined;
        this.activeColumnDrop = null;
      }
      this.lastDropPoint = null;
      window.setTimeout(() => {
        this.justDragged = false;
      }, 0);
    },
    isOnForm(event) {
      return Boolean(event.target?.closest?.('.canvas-card'));
    },
    onBackgroundDragOver(event) {
      if (this.isOnForm(event)) {
        return;
      }
      if (!this.isDropArmed) {
        return;
      }
      event.dataTransfer && (event.dataTransfer.dropEffect = 'move');
      this.updateDropTargetFromPoint(event);
    },
    onBackgroundDrop(event) {
      if (this.isOnForm(event)) {
        return;
      }
      if (this.isDropArmed) {
        this.updateDropTargetFromPoint(event);
        this.onCanvasDropEvent(event);
        return;
      }
      this.discardOntoBackground();
    },
    onBackgroundClick(event) {
      if (this.isOnForm(event) || this.justDragged) {
        return;
      }
      if (this.armedType) {
        this.$emit('cancel-place');
      }
      this.$emit('select', null);
    },
    discardOntoBackground() {
      this.droppedOnCanvas = true;
      this.draggingBlockId = null;
      this.hideDragSource = false;
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      if (this.armedType || this.draggingType) {
        this.$emit('cancel-place');
      }
    },
    onEditableClick(block, event) {
      if (this.isDropArmed || this.justDragged) {
        return;
      }
      this.startEdit(block, event);
    },
    onSettingClick(key, block, event) {
      if (this.isDropArmed || this.justDragged) {
        return;
      }
      this.startSettingEdit(key, block, event);
    },
    focusInlineEditor() {
      this.$nextTick(() => {
        const el = this.$el.querySelector('[data-inline-editor]');
        if (!el || typeof el.focus !== 'function') {
          return;
        }
        const block = findBlock(this.layout, this.editingBlockId);
        if (
          block &&
          (block.type === 'heading' ||
            block.type === 'text' ||
            block.type === 'button')
        ) {
          const fallback =
            block.type === 'heading'
              ? 'Heading'
              : block.type === 'button'
                ? 'Click here'
                : 'Add your text here';
          el.innerHTML = this.inlineHtml(block, fallback);
        } else if (
          this.editingSettingKey === 'name' ||
          this.editingSettingKey === 'description' ||
          this.editingSettingKey === 'button_text'
        ) {
          const fallback =
            this.editingSettingKey === 'name'
              ? 'Title'
              : this.editingSettingKey === 'button_text'
                ? 'Buy now'
                : 'Description';
          el.innerHTML = this.settingHtml(this.editingSettingKey, fallback);
        }
        el.focus();
        const selection = window.getSelection?.();
        if (!selection || !document.createRange) {
          return;
        }
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
        this.syncActiveFormats();
      });
    },
    startEdit(block, event) {
      if (!this.isInlineEditable(block.type)) {
        return;
      }
      this.$emit('select', block.id);
      if (this.editingBlockId === block.id && !this.editingSettingKey) {
        return;
      }
      event?.preventDefault();
      this.editingSettingKey = null;
      this.editingBlockId = block.id;
      this.focusInlineEditor();
    },
    startSettingEdit(key, block, event) {
      this.$emit('select', block.id);
      if (this.editingSettingKey === key && this.editingBlockId === block.id) {
        return;
      }
      event?.preventDefault();
      this.editingSettingKey = key;
      this.editingBlockId = block.id;
      this.focusInlineEditor();
    },
    onEditorKeydown(block, event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.commitEdit(block, event);
        return;
      }
      if (event.key === 'Enter' && block.type !== 'text') {
        event.preventDefault();
        event.target.blur();
      }
    },
    onSettingKeydown(key, event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.commitSettingEdit(key, event);
        return;
      }
      if (event.key === 'Enter' && key !== 'description') {
        event.preventDefault();
        event.target.blur();
      }
    },
    commitEdit(block, event) {
      if (this.editingBlockId !== block.id) {
        return;
      }
      let text;
      if (
        block.type === 'heading' ||
        block.type === 'text' ||
        block.type === 'button'
      ) {
        text = sanitizeInlineHtml(event.target.innerHTML || '');
      } else {
        text = (event.target.innerText || '').replace(/\s+/g, ' ').trim();
      }
      this.editingBlockId = null;
      this.editingSettingKey = null;
      if (
        (block.type === 'heading' || block.type === 'text') &&
        isEmptyEditableText(text)
      ) {
        this.$emit('remove-block', block.id);
        return;
      }
      this.$emit('update-text', { id: block.id, text });
    },
    applyInlineFormat(command) {
      if (
        command !== 'bold' &&
        command !== 'italic' &&
        command !== 'underline' &&
        command !== 'strikeThrough'
      ) {
        return;
      }
      if (!this.editingBlockId) {
        return;
      }
      document.execCommand(command, false, null);
      this.syncActiveFormats();
    },
    selectedFormatHtml() {
      const block = findBlock(this.layout, this.selectedBlockId);
      if (!block) {
        return '';
      }
      if (block.type === 'heading' || block.type === 'text' || block.type === 'button') {
        return String(block.props?.text || '');
      }
      if (block.type === 'system.title') {
        return String(this.settings.name || '');
      }
      if (block.type === 'system.description') {
        return String(this.settings.description || '');
      }
      if (block.type === 'system.checkoutPackage') {
        return String(this.settings.button_text || '');
      }
      return '';
    },
    queryFormatCommand(command) {
      try {
        return Boolean(document.queryCommandState?.(command));
      } catch {
        return false;
      }
    },
    selectionIsInInlineEditor() {
      const selection = window.getSelection?.();
      const node = selection?.anchorNode;
      if (!node || !this.$el) {
        return false;
      }
      const el =
        node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      return Boolean(el?.closest?.('[data-inline-editor]'));
    },
    syncActiveFormats() {
      let next = {
        bold: false,
        italic: false,
        underline: false,
        strikeThrough: false,
      };
      if (this.editingBlockId && this.selectionIsInInlineEditor()) {
        next = {
          bold: this.queryFormatCommand('bold'),
          italic: this.queryFormatCommand('italic'),
          underline: this.queryFormatCommand('underline'),
          strikeThrough: this.queryFormatCommand('strikeThrough'),
        };
      } else {
        const html = this.selectedFormatHtml();
        next = {
          bold: /<(?:b|strong)\b/i.test(html),
          italic: /<(?:i|em)\b/i.test(html),
          underline: /<(?:u)\b/i.test(html),
          strikeThrough: /<(?:s|strike|del)\b/i.test(html),
        };
      }
      if (
        next.bold === this.activeFormats.bold &&
        next.italic === this.activeFormats.italic &&
        next.underline === this.activeFormats.underline &&
        next.strikeThrough === this.activeFormats.strikeThrough
      ) {
        return;
      }
      this.activeFormats = next;
      this.$emit('format-state', next);
    },
    commitSettingEdit(key, event) {
      if (this.editingSettingKey !== key) {
        return;
      }
      let text;
      if (key === 'name' || key === 'description' || key === 'button_text') {
        text = sanitizeInlineHtml(event.target.innerHTML || '');
      } else {
        text = event.target.innerText || '';
        if (key !== 'description') {
          text = text.replace(/\s+/g, ' ').trim();
        } else {
          text = text.replace(/\n$/, '');
        }
      }
      const plain = plainTextFromHtml(text).replace(/\s+/g, ' ').trim();
      if (
        (key === 'email' && (plain === '' || plain === 'Add email')) ||
        (key === 'phone' && (plain === '' || plain === 'Add phone')) ||
        (key === 'name' && (plain === '' || plain === 'Title')) ||
        (key === 'description' && (plain === '' || plain === 'Description'))
      ) {
        text = '';
      }
      this.editingSettingKey = null;
      this.editingBlockId = null;
      this.$emit('update-setting', { key, value: text });
    },
  },
};
</script>
<style scoped>
.design-canvas {
  position: relative;
  min-height: 36rem;
  padding-bottom: 2rem;
}
.canvas-header {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 3.5rem;
  padding: 0.625rem 0;
  box-shadow: 0 0 4px 0 rgba(97, 112, 128, 0.11);
  margin-bottom: 1rem;
}
.canvas-card {
  max-width: 800px;
  margin: 0 auto;
  background: #fff;
  padding: 20px 20px 0;
}
.block-shell {
  position: relative;
  cursor: grab;
  border-radius: 4px;
  min-height: 1.5rem;
  padding: 0.15rem 0.25rem;
  text-align: center;
  user-select: none;
}
.block-shell.editing {
  user-select: text;
  cursor: text;
}
.block-remove {
  position: absolute;
  top: -6px;
  right: -6px;
  z-index: 2;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid #d0d5db;
  border-radius: 50%;
  background: #fff;
  color: #617080;
  font-size: 14px;
  line-height: 16px;
  cursor: pointer;
}
.block-remove:hover {
  border-color: #c0392b;
  background: #c0392b;
  color: #fff;
}
.canvas-row.row-dragging .block-shell {
  visibility: hidden;
  height: 0;
  min-height: 0;
  padding: 0;
  margin: 0;
  overflow: hidden;
  border: none;
}
.locked-copy {
  cursor: pointer;
}
.editable-copy {
  cursor: text;
}
.remaining.muted {
  font-weight: 400;
  color: #8b9bac;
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
.pricing {
  margin: 0;
}
.remaining {
  font-weight: 600;
  margin: 0;
}
.cta {
  width: 100%;
  color: #fff;
  border: none;
  padding: 0.75rem 1rem;
  font-weight: 600;
  border-radius: 4px;
  margin: 0;
  text-align: center;
  box-sizing: border-box;
  white-space: nowrap;
}
.custom-button {
  width: auto;
  min-width: 10rem;
  color: #fff;
  border: none;
  padding: 0.75rem 1.25rem;
  font-weight: 600;
  border-radius: 4px;
  margin: 0;
  display: inline-block;
  text-align: center;
  box-sizing: border-box;
  white-space: nowrap;
}
.help-footer {
  margin: 1rem -20px 0;
  padding: 1rem;
  background: rgb(235, 244, 250);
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
.custom-image {
  display: block;
  max-width: 100%;
  margin-bottom: 0;
  -webkit-user-drag: none;
}
.image-placeholder {
  min-height: 120px;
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
.columns-grid {
  width: 100%;
}
.column-cell {
  min-width: 0;
  box-sizing: border-box;
  text-align: inherit;
}
.column-cell.empty {
  min-height: 2rem;
}
.column-cell.drop-target {
  outline: 2px dashed #1589c2;
  outline-offset: 2px;
  background: rgba(21, 137, 194, 0.06);
  border-radius: 6px;
}
.column-divider {
  min-height: 1.25rem;
}
.insert-gap {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.12s ease;
}
.insert-gap.open {
  grid-template-rows: 1fr;
  margin: 0.35rem 0;
}
.insert-gap-inner {
  overflow: hidden;
}
[data-inline-editor] {
  outline: none;
  cursor: text;
  min-width: 1ch;
  border: 1px solid #d0d5db;
  border-radius: 4px;
  padding: 0.15rem 0.35rem;
  box-sizing: border-box;
}
.custom-text[data-inline-editor] {
  white-space: pre-wrap;
}
</style>
