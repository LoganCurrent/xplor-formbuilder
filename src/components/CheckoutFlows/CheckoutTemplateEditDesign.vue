<template>
  <transition name="fade">
    <div
      class="modal show"
      :class="{ 'below-growth-hub-nav': $isGrowthHubActive }"
      style="display: block"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <div class="v2__heading">
              Design {{ checkoutflow.name || 'Landing Page' }}
            </div>
            <div class="header-actions">
              <div v-if="isVisualEditorEnabled" class="history-actions">
                <ApolloTooltip text="Undo (Ctrl+Z)" position="bottom-middle">
                  <ApolloButton
                    variant="secondary"
                    size="sm"
                    :disabled="!canUndoDesign"
                    aria-label="Undo"
                    @click.stop="undoDesign"
                  >
                    <ApolloIcon icon="arrow-rotate-anticlockwise-1" :size="14" />
                  </ApolloButton>
                </ApolloTooltip>
                <ApolloTooltip text="Redo (Ctrl+Shift+Z)" position="bottom-middle">
                  <ApolloButton
                    variant="secondary"
                    size="sm"
                    :disabled="!canRedoDesign"
                    aria-label="Redo"
                    @click.stop="redoDesign"
                  >
                    <ApolloIcon
                      class="history-redo-icon"
                      icon="arrow-rotate-anticlockwise-1"
                      :size="14"
                    />
                  </ApolloButton>
                </ApolloTooltip>
              </div>
              <ApolloButton
                variant="primary"
                @click.stop="saveDetails"
                :disabled="!allFieldsValid"
                >Save and Exit</ApolloButton
              >
            </div>
          </div>
          <div class="modal-body">
            <div
              class="bb-container modal-container"
              :class="{ 'visual-editor': isVisualEditorEnabled }"
            >
              <aside
                v-if="isVisualEditorEnabled"
                class="bb-aside palette-col"
              >
                <LandingPageDesignPalette
                  :armed-type="armedBlockType"
                  @drag-start="onPaletteDragStart"
                  @arm="onPaletteArm"
                />
              </aside>
              <aside v-else class="bb-aside side-width">
                <LandingPageChromeFields
                  :fields="fieldsComputed"
                  :form-fields="formFields"
                  :field-errors="fieldErrors"
                  :font-choices="fontChoices"
                  @validate="validateField"
                  @upload="changeLogo"
                  @clear-image="clearImage"
                  @update-field="onChromeFieldUpdate"
                  @end-history-gesture="endHistoryGesture"
                  @preview-font="onPageFontPreview"
                />
              </aside>
              <main
                class="bb-main"
                @click="onPreviewPaneClick"
                @dragover.prevent="onPreviewPaneDragOver"
                @drop.prevent="onPreviewPaneDrop"
              >
                <div class="heading">Preview</div>
                <div class="preview" ref="previewWrap">
                  <div class="browser-container">
                    <div class="circles">
                      <div class="circle"></div>
                      <div class="circle"></div>
                      <div class="circle"></div>
                    </div>
                    <div class="input"></div>
                    <div class="circles">
                      <div class="circle"></div>
                      <div class="circle"></div>
                      <div class="circle"></div>
                    </div>
                  </div>
                  <LandingPageDesignCanvas
                    v-if="isVisualEditorEnabled"
                    ref="designCanvas"
                    :layout="pageLayout"
                    :checkoutflow="checkoutflow"
                    :chrome="formFields"
                    :selected-block-id="selectedBlockId"
                    :armed-type="armedBlockType"
                    :dragging-type="draggingType"
                    :page-copy="pageCopy"
                    :preview-font-family="previewFontFamily"
                    :preview-block-id="previewBlockId"
                    @select="onCanvasSelect"
                    @drop="onCanvasDrop"
                    @move="onCanvasMove"
                    @remove-block="onCanvasRemoveBlock"
                    @resize-sections="onResizeSections"
                    @resize-section-height="onResizeSectionHeight"
                    @resize-end="endHistoryGesture"
                    @update-block-props="onCanvasBlockProps"
                    @cancel-place="onPaletteDragEnd"
                    @update-text="onCanvasTextUpdate"
                    @update-setting="onCanvasSettingUpdate"
                    @format-state="onFormatState"
                  />
                  <div v-else class="iframe-wrap">
                    <iframe
                      id="iframe"
                      ref="previewIframe"
                      src=""
                      class="preview-rendering"
                      height="100%"
                    ></iframe>
                  </div>
                </div>
              </main>
              <aside
                v-if="isVisualEditorEnabled"
                class="bb-aside side-width inspector-col"
              >
                <LandingPageDesignInspector
                  :selected-block="selectedBlock"
                  :page-font="formFields['key-page-font-family']"
                  :page-copy="pageCopy"
                  :paired-section="selectedSectionIsPaired"
                  :active-formats="activeFormats"
                  @update-props="onBlockPropsUpdate"
                  @update-setting="onCanvasSettingUpdate"
                  @remove="onRemoveSelectedBlock"
                  @upload-image="onBlockImageUpload"
                  @close="onCanvasSelect(null)"
                  @preview-font="onBlockFontPreview"
                  @end-history-gesture="endHistoryGesture"
                  @format-inline="onFormatInline"
                >
                  <LandingPageChromeFields
                    :fields="fieldsComputed"
                    :form-fields="formFields"
                    :field-errors="fieldErrors"
                    :font-choices="fontChoices"
                    @validate="validateField"
                    @upload="changeLogo"
                    @clear-image="clearImage"
                    @update-field="onChromeFieldUpdate"
                    @end-history-gesture="endHistoryGesture"
                    @preview-font="onPageFontPreview"
                  />
                </LandingPageDesignInspector>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import _ from 'lodash';
import EventBus from '@/event-bus';
import * as api from '@/api';
import Fonts from '@/values/fonts';
import updateLandingPageURL from '@/utils/updateLandingPageURL';
import LandingPageChromeFields from './LandingPageChromeFields.vue';
import LandingPageDesignCanvas from './LandingPageDesignCanvas.vue';
import LandingPageDesignInspector from './LandingPageDesignInspector.vue';
import LandingPageDesignPalette from './LandingPageDesignPalette.vue';
import {
  PAGE_LAYOUT_TEMPLATE_KEY,
  PAGE_SECTION_ID,
  canDropInColumn,
  createCustomBlock,
  createDefaultLayout,
  ensureRequiredSystemBlocks,
  findBlock,
  findPageRowForBlock,
  insertBesidePageItem,
  insertBlockAfter,
  insertPageSectionInNewRow,
  isCustomBlockType,
  moveBesidePageItem,
  moveBlockAfter,
  movePageSectionInNewRow,
  parsePageLayout,
  removeBlock,
  resizeAdjacentSectionWidths,
  resizeSectionHeight,
  setSectionWidth,
  shouldDeleteEmptyTextBlock,
  stringifyPageLayout,
  updateBlockProps,
  deletionBlockedMessage,
} from '@/utils/landingPageLayout';
import {
  coalesceKeyForBlockProps,
  coalesceKeyForPageCopy,
  createDesignHistory,
} from '@/utils/landingPageDesignHistory';
import {
  editorMessage,
  isRuntimeMessage,
} from '@/utils/landingPageEditorProtocol';

export default {
  props: ['checkoutflow', 'template'],
  components: {
    LandingPageChromeFields,
    LandingPageDesignPalette,
    LandingPageDesignInspector,
    LandingPageDesignCanvas,
  },
  data() {
    return {
      settings: {
        template: {},
      },
      fonts: Fonts,
      rules: {
        number: [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        text: [{ message: 'required', validator: (value) => !!value }],
        'long-text': [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        'font-family': [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        color: [{ message: 'required', validator: (value) => !!value }],
        image: [],
      },
      fieldErrors: {},
      formFields: {},
      pageLayout: createDefaultLayout(),
      selectedBlockId: null,
      armedBlockType: null,
      draggingType: null,
      previewPageFont: null,
      previewBlockFont: null,
      dropSlots: [],
      activeDropAfterId: undefined,
      iframeReady: false,
      pageCopy: {
        name: '',
        description: '',
        button_text: '',
        button_color: '',
        email: '',
        phone: '',
      },
      designHistory: createDesignHistory(),
      historyTick: 0,
      activeFormats: {
        bold: false,
        italic: false,
        underline: false,
        strikeThrough: false,
      },
    };
  },
  created() {
    this.fetchPreview();

    if (this.template && this.template.fields) {
      const fields = JSON.parse(this.template.fields);
      // eslint-disable-next-line
      for (const k in fields) {
        // eslint-disable-next-line
        if (
          fields[k].hasOwnProperty('key') &&
          fields[k].hasOwnProperty('default')
        ) {
          this.formFields = {
            ...this.formFields,
            [fields[k].key]: fields[k].default,
          };
        }

        // eslint-disable-next-line
        if (
          fields[k].hasOwnProperty('key') &&
          !fields[k].hasOwnProperty('default')
        ) {
          this.formFields = {
            ...this.formFields,
            [fields[k].key]: '',
          };
        }
      }
    }

    if (this.checkoutflow.settings && this.checkoutflow.settings.template) {
      const savedTemplate = this.checkoutflow.settings.template;
      // eslint-disable-next-line
      for (const k in savedTemplate) {
        // eslint-disable-next-line
        if (Object.prototype.hasOwnProperty.call(savedTemplate, k)) {
          this.formFields = {
            ...this.formFields,
            [k]: savedTemplate[k],
          };
        }
      }
    }

    const parsedLayout = parsePageLayout(
      this.formFields[PAGE_LAYOUT_TEMPLATE_KEY]
    );
    this.pageLayout = parsedLayout || createDefaultLayout();
    if (this.isVisualEditorEnabled || parsedLayout) {
      this.formFields[PAGE_LAYOUT_TEMPLATE_KEY] = stringifyPageLayout(
        this.pageLayout
      );
    }

    const savedSettings = this.checkoutflow.settings || {};
    this.pageCopy = {
      name: savedSettings.name || '',
      description: savedSettings.description || '',
      button_text: savedSettings.button_text || '',
      button_color: savedSettings.button_color || '',
      email: savedSettings.email || '',
      phone: savedSettings.phone || '',
    };
  },
  mounted() {
    window.addEventListener('message', this.onRuntimeMessage);
    window.addEventListener('dragend', this.onPaletteDragEnd);
    window.addEventListener('keydown', this.onEditorShortcut, true);
  },
  beforeUnmount() {
    window.removeEventListener('message', this.onRuntimeMessage);
    window.removeEventListener('dragend', this.onPaletteDragEnd);
    window.removeEventListener('keydown', this.onEditorShortcut, true);
  },
  computed: {
    allFieldsValid() {
      for (const field of this.fieldsComputed) {
        const rules = this.rules[field.type];
        const value = this.formFields[field.key];
        const hasError = rules?.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
    fontChoices() {
      return this.fonts.map((item) => ({
        label: item.label,
        value: item.label,
      }));
    },
    fields() {
      if (this.template) {
        return JSON.parse(this.template.fields).sort((f) => f.order);
      }

      return null;
    },
    fieldsComputed() {
      const list = this.fields || [];
      const hidden = new Set([PAGE_LAYOUT_TEMPLATE_KEY]);
      if (this.isVisualEditorEnabled) {
        hidden.add('key-page-color');
      }
      const filtered = list.filter(
        (field) => field.type === 'divider' || !hidden.has(field.key)
      );
      return filtered.filter((field, index, fields) => {
        if (field.type !== 'divider') {
          return true;
        }
        const previous = fields[index - 1];
        const next = fields[index + 1];
        return (
          previous &&
          next &&
          previous.type !== 'divider' &&
          next.type !== 'divider'
        );
      });
    },
    isVisualEditorEnabled() {
      return (
        this.$store.getters.featureFlags.landingPageVisualEditor === true
      );
    },
    selectedBlock() {
      return findBlock(this.pageLayout, this.selectedBlockId);
    },
    selectedSectionIsPaired() {
      const block = this.selectedBlock;
      if (!block || block.type !== 'section') {
        return false;
      }
      const row = findPageRowForBlock(this.pageLayout.blocks, block.id);
      return Boolean(row && row.length === 2);
    },
    previewFontFamily() {
      return this.previewBlockFont || this.previewPageFont || null;
    },
    previewBlockId() {
      return this.previewBlockFont ? this.selectedBlockId : null;
    },
    canUndoDesign() {
      return this.historyTick >= 0 && this.designHistory.canUndo;
    },
    canRedoDesign() {
      return this.historyTick >= 0 && this.designHistory.canRedo;
    },
  },
  methods: {
    captureDocumentSnapshot() {
      return {
        pageLayout: this.pageLayout,
        pageCopy: this.pageCopy,
        formFields: this.formFields,
        selectedBlockId: this.selectedBlockId,
      };
    },
    bumpHistory() {
      this.historyTick += 1;
    },
    applyDocumentChange(mutator, coalesceKey) {
      if (this.isVisualEditorEnabled) {
        this.designHistory.push(this.captureDocumentSnapshot(), {
          coalesceKey,
        });
        this.bumpHistory();
      }
      mutator();
    },
    restoreDocumentSnapshot(snapshot) {
      this.pageLayout = snapshot.pageLayout;
      this.pageCopy = snapshot.pageCopy;
      this.formFields = snapshot.formFields;
      this.selectedBlockId =
        snapshot.selectedBlockId &&
        findBlock(snapshot.pageLayout, snapshot.selectedBlockId)
          ? snapshot.selectedBlockId
          : null;
    },
    undoDesign() {
      if (!this.isVisualEditorEnabled) {
        return;
      }
      const previous = this.designHistory.undo(this.captureDocumentSnapshot());
      if (!previous) {
        return;
      }
      this.restoreDocumentSnapshot(previous);
      this.bumpHistory();
    },
    redoDesign() {
      if (!this.isVisualEditorEnabled) {
        return;
      }
      const next = this.designHistory.redo(this.captureDocumentSnapshot());
      if (!next) {
        return;
      }
      this.restoreDocumentSnapshot(next);
      this.bumpHistory();
    },
    endHistoryGesture() {
      this.designHistory.endGesture();
    },
    onChromeFieldUpdate({ key, value, coalesceKey }) {
      this.applyDocumentChange(() => {
        this.formFields = {
          ...this.formFields,
          [key]: value,
        };
      }, coalesceKey);
      if (coalesceKey && String(coalesceKey).startsWith('chrome:color:')) {
        this.designHistory.beginGesture(coalesceKey);
      }
    },
    validateField(value, field) {
      const rules = this.rules[field.type];
      const failedRule = rules.find((rule) => !rule.validator(value));

      this.fieldErrors = {
        ...this.fieldErrors,
        [field.key]: failedRule?.message || '',
      };

      if (!failedRule) {
        this.fieldEdited();
      }
    },
    fieldEdited: _.debounce(function customFunction() {
      if (this.isVisualEditorEnabled) {
        return;
      }
      const payload = {
        settings: {
          template: this.formFields,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then(() => {
          this.fetchPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }, 200),
    syncLayoutIntoFormFields() {
      if (!this.isVisualEditorEnabled) {
        return;
      }
      this.formFields = {
        ...this.formFields,
        [PAGE_LAYOUT_TEMPLATE_KEY]: stringifyPageLayout(this.pageLayout),
      };
    },
    postToIframe(message) {
      if (this.isVisualEditorEnabled) {
        return;
      }
      const iframe = this.$refs.previewIframe || document.getElementById('iframe');
      if (typeof iframe?.contentWindow?.postMessage !== 'function') {
        return;
      }
      iframe.contentWindow.postMessage(message, '*');
    },
    sendLayoutToIframe() {
      if (!this.isVisualEditorEnabled) {
        return;
      }
      this.postToIframe(
        editorMessage('init', { layout: this.pageLayout })
      );
      this.postToIframe(
        editorMessage('setLayout', { layout: this.pageLayout })
      );
      if (this.selectedBlockId) {
        this.postToIframe(
          editorMessage('select', { id: this.selectedBlockId })
        );
      }
    },
    onRuntimeMessage(event) {
      if (!this.isVisualEditorEnabled || !isRuntimeMessage(event.data)) {
        return;
      }
      const data = event.data;
      if (data.type === 'ready') {
        this.iframeReady = true;
        this.sendLayoutToIframe();
        return;
      }
      if (data.type === 'select') {
        this.onCanvasSelect(data.id || null);
        return;
      }
      if (data.type === 'slots') {
        this.dropSlots = data.slots || [];
        return;
      }
      if (data.type === 'drop') {
        const type = this.draggingType || this.armedBlockType;
        if (type && isCustomBlockType(type)) {
          this.insertAt(data.afterId == null ? null : data.afterId, type);
        }
        this.armedBlockType = null;
        this.draggingType = null;
      }
    },
    insertAt(afterId, type, columnTarget) {
      const parent = columnTarget?.parentId
        ? findBlock(this.pageLayout, columnTarget.parentId)
        : null;
      if (parent?.type === 'columns' && !canDropInColumn(type)) {
        return;
      }
      if (type === 'section') {
        this.applyDocumentChange(() => {
          const block = createCustomBlock(type);
          const neighborId =
            afterId ||
            this.pageLayout.blocks.find((item) => item.type === 'section')?.id ||
            null;
          const side = afterId ? 'after' : 'before';
          this.pageLayout = insertPageSectionInNewRow(
            this.pageLayout,
            neighborId || PAGE_SECTION_ID,
            side,
            block
          );
          this.selectedBlockId = block.id;
          this.armedBlockType = null;
          this.draggingType = null;
        });
        return;
      }
      this.applyDocumentChange(() => {
        const block = createCustomBlock(type);
        this.pageLayout = insertBlockAfter(
          this.pageLayout,
          afterId,
          block,
          columnTarget
        );
        this.selectedBlockId = block.id;
        this.armedBlockType = null;
        this.draggingType = null;
      });
    },
    onCanvasDrop({ afterId, type, parentId, columnIndex, side, neighborId, pinToBottom }) {
      const cardStack =
        type === 'card' &&
        (side === 'before' || side === 'after') &&
        neighborId;
      if (
        type &&
        isCustomBlockType(type) &&
        ((side === 'left' || side === 'right') && neighborId || cardStack)
      ) {
        this.applyDocumentChange(() => {
          const block = createCustomBlock(type);
          this.pageLayout = insertBesidePageItem(
            this.pageLayout,
            neighborId,
            side,
            block
          );
          this.selectedBlockId = block.id;
          this.armedBlockType = null;
          this.draggingType = null;
        });
        this.onPaletteDragEnd();
        return;
      }
      if (
        type === 'section' &&
        (side === 'before' || side === 'after') &&
        neighborId
      ) {
        this.applyDocumentChange(() => {
          const block = createCustomBlock(type);
          this.pageLayout = insertPageSectionInNewRow(
            this.pageLayout,
            neighborId,
            side,
            block
          );
          this.selectedBlockId = block.id;
          this.armedBlockType = null;
          this.draggingType = null;
        });
        this.onPaletteDragEnd();
        return;
      }
      const columnTarget =
        parentId != null || pinToBottom
          ? { parentId, columnIndex, pinToBottom }
          : null;
      if (type && isCustomBlockType(type)) {
        this.insertAt(afterId, type, columnTarget);
      }
      this.onPaletteDragEnd();
    },
    onCanvasMove({ id, afterId, parentId, columnIndex, side, neighborId, pinToBottom }) {
      const moving = findBlock(this.pageLayout, id);
      const cardStack =
        moving?.type === 'card' &&
        (side === 'before' || side === 'after') &&
        neighborId;
      if (
        ((side === 'left' || side === 'right') && neighborId) ||
        cardStack
      ) {
        this.applyDocumentChange(() => {
          this.pageLayout = moveBesidePageItem(
            this.pageLayout,
            id,
            neighborId,
            side
          );
          this.selectedBlockId = id;
        });
        return;
      }
      if ((side === 'before' || side === 'after') && neighborId) {
        if (moving?.type === 'section') {
          this.applyDocumentChange(() => {
            this.pageLayout = movePageSectionInNewRow(
              this.pageLayout,
              id,
              neighborId,
              side
            );
            this.selectedBlockId = id;
          });
          return;
        }
      }
      const columnTarget =
        parentId != null || pinToBottom
          ? { parentId, columnIndex, pinToBottom }
          : null;
      this.applyDocumentChange(() => {
        this.pageLayout = moveBlockAfter(
          this.pageLayout,
          id,
          afterId,
          columnTarget
        );
        this.selectedBlockId = id;
      });
    },
    tryRemoveBlock(id) {
      const block = findBlock(this.pageLayout, id);
      const message = deletionBlockedMessage(block);
      if (message) {
        this.$message({ type: 'error', message });
        return;
      }
      this.applyDocumentChange(() => {
        this.pageLayout = ensureRequiredSystemBlocks(
          removeBlock(this.pageLayout, id)
        );
        if (this.selectedBlockId === id) {
          this.selectedBlockId = null;
        }
      });
    },
    onCanvasRemoveBlock(id) {
      this.tryRemoveBlock(id);
    },
    onResizeSections({ leftId, rightId, leftPercent }) {
      const key = `section-width:${leftId}:${rightId}`;
      this.applyDocumentChange(() => {
        this.pageLayout = resizeAdjacentSectionWidths(
          this.pageLayout,
          leftId,
          rightId,
          leftPercent
        );
      }, key);
      this.designHistory.beginGesture(key);
    },
    onResizeSectionHeight({ sectionId, height }) {
      if (!sectionId) {
        return;
      }
      const key = `size:${sectionId}:minHeight`;
      this.applyDocumentChange(() => {
        this.pageLayout = resizeSectionHeight(
          this.pageLayout,
          sectionId,
          height
        );
      }, key);
      this.designHistory.beginGesture(key);
    },
    onCanvasBlockProps({ id, props }) {
      if (!id || !props) {
        return;
      }
      this.selectedBlockId = id;
      this.onBlockPropsUpdate(props);
      const key = coalesceKeyForBlockProps(id, props);
      if (key && key.startsWith('size:')) {
        this.designHistory.beginGesture(key);
      }
    },
    removeEmptyTextBlockIfNeeded(id) {
      const block = findBlock(this.pageLayout, id);
      if (!shouldDeleteEmptyTextBlock(block)) {
        return false;
      }
      this.onCanvasRemoveBlock(id);
      return true;
    },
    onCanvasSelect(id) {
      const previousId = this.selectedBlockId;
      if (previousId && previousId !== id) {
        this.removeEmptyTextBlockIfNeeded(previousId);
      }
      this.selectedBlockId = id;
    },
    onCanvasTextUpdate({ id, text }) {
      const block = findBlock(this.pageLayout, id);
      if (
        block &&
        shouldDeleteEmptyTextBlock({
          ...block,
          props: { ...block.props, text },
        })
      ) {
        this.onCanvasRemoveBlock(id);
        return;
      }
      this.applyDocumentChange(() => {
        this.selectedBlockId = id;
        this.pageLayout = updateBlockProps(this.pageLayout, id, { text });
      });
    },
    onCanvasSettingUpdate({ key, value }) {
      const coalesceKey = coalesceKeyForPageCopy(key);
      this.applyDocumentChange(() => {
        this.pageCopy = {
          ...this.pageCopy,
          [key]: value,
        };
      }, coalesceKey);
      if (coalesceKey && coalesceKey.startsWith('color:')) {
        this.designHistory.beginGesture(coalesceKey);
      }
    },
    onPaletteArm(type) {
      this.armedBlockType =
        this.armedBlockType === type ? null : type;
    },
    onPreviewPaneClick(event) {
      if (event.target?.closest?.('.canvas-card')) {
        return;
      }
      this.onCanvasSelect(null);
    },
    onPageFontPreview(font) {
      this.previewPageFont = font;
      this.previewBlockFont = null;
    },
    onBlockFontPreview(font) {
      this.previewBlockFont = font;
      this.previewPageFont = null;
    },
    previewCanvas() {
      return this.$refs.designCanvas;
    },
    onFormatInline(command) {
      this.previewCanvas()?.applyInlineFormat?.(command);
    },
    onFormatState(formats) {
      this.activeFormats = {
        bold: Boolean(formats?.bold),
        italic: Boolean(formats?.italic),
        underline: Boolean(formats?.underline),
        strikeThrough: Boolean(formats?.strikeThrough),
      };
    },
    onPreviewPaneDragOver(event) {
      if (event.target?.closest?.('.design-canvas')) {
        return;
      }
      const canvas = this.previewCanvas();
      if (
        !canvas?.isDropArmed ||
        typeof canvas.updateDropTargetFromPoint !== 'function'
      ) {
        return;
      }
      canvas.updateDropTargetFromPoint(event);
    },
    onPreviewPaneDrop(event) {
      if (event.target?.closest?.('.design-canvas')) {
        return;
      }
      const canvas = this.previewCanvas();
      if (
        !canvas?.isDropArmed ||
        typeof canvas.onCanvasDropEvent !== 'function'
      ) {
        return;
      }
      canvas.updateDropTargetFromPoint(event);
      canvas.onCanvasDropEvent(event);
    },
    onEditorShortcut(event) {
      const isMod = event.ctrlKey || event.metaKey;
      const key = String(event.key || '').toLowerCase();
      const code = String(event.code || '');
      const isUndoKey = key === 'z' || code === 'KeyZ';
      const isRedoKey = key === 'y' || code === 'KeyY';
      if (this.isVisualEditorEnabled && isMod && (isUndoKey || isRedoKey)) {
        event.preventDefault();
        event.stopPropagation();
        if (isRedoKey || (isUndoKey && event.shiftKey)) {
          this.redoDesign();
          return;
        }
        this.undoDesign();
        return;
      }
      if (event.key !== 'Escape') {
        return;
      }
      if (!this.armedBlockType && !this.draggingType) {
        return;
      }
      event.preventDefault();
      this.armedBlockType = null;
      this.onPaletteDragEnd();
    },
    onPaletteDragStart(type) {
      this.draggingType = type;
      this.postToIframe(editorMessage('dragStart', { blockType: type }));
    },
    onPaletteDragEnd() {
      this.postToIframe(editorMessage('dragEnd'));
      this.activeDropAfterId = undefined;
      window.setTimeout(() => {
        this.draggingType = null;
      }, 0);
    },
    slotAfterIdAtPoint(clientX, clientY) {
      const iframe =
        this.$refs.previewIframe || document.getElementById('iframe');
      if (!iframe) {
        return undefined;
      }
      const iframeRect = iframe.getBoundingClientRect();
      let match;
      let matchDistance = Infinity;
      for (const slot of this.dropSlots) {
        const top = iframeRect.top + slot.top;
        const left = iframeRect.left + slot.left;
        const right = left + slot.width;
        const bottom = top + slot.height;
        const withinX = clientX >= left && clientX <= right;
        const withinY = clientY >= top - 8 && clientY <= bottom + 8;
        if (withinX && withinY) {
          const mid = (top + bottom) / 2;
          const distance = Math.abs(clientY - mid);
          if (distance < matchDistance) {
            matchDistance = distance;
            match = slot.afterId;
          }
        }
      }
      return match;
    },
    onOverlayDragOver(event) {
      this.activeDropAfterId = this.slotAfterIdAtPoint(
        event.clientX,
        event.clientY
      );
      this.postToIframe(
        editorMessage('select', { id: this.selectedBlockId })
      );
    },
    onOverlayDrop(event) {
      const afterId = this.slotAfterIdAtPoint(event.clientX, event.clientY);
      const type = this.draggingType || event.dataTransfer.getData('text/plain');
      if (type && isCustomBlockType(type) && afterId !== undefined) {
        this.insertAt(afterId, type);
      }
      this.onPaletteDragEnd();
    },
    onBlockPropsUpdate(props) {
      if (!this.selectedBlockId) {
        return;
      }
      const coalesceKey = coalesceKeyForBlockProps(
        this.selectedBlockId,
        props
      );
      this.applyDocumentChange(() => {
        if (
          this.selectedBlock?.type === 'section' &&
          Object.prototype.hasOwnProperty.call(props, 'width')
        ) {
          this.pageLayout = setSectionWidth(
            this.pageLayout,
            this.selectedBlockId,
            Number(props.width)
          );
          const rest = { ...props };
          delete rest.width;
          if (Object.keys(rest).length) {
            this.pageLayout = updateBlockProps(
              this.pageLayout,
              this.selectedBlockId,
              rest
            );
          }
          return;
        }
        this.pageLayout = updateBlockProps(
          this.pageLayout,
          this.selectedBlockId,
          props
        );
      }, coalesceKey);
      if (coalesceKey && coalesceKey.startsWith('color:')) {
        this.designHistory.beginGesture(coalesceKey);
      }
    },
    onRemoveSelectedBlock() {
      if (!this.selectedBlockId) {
        return;
      }
      this.tryRemoveBlock(this.selectedBlockId);
    },
    onBlockImageUpload(payload) {
      const formData = new FormData();
      formData.append('image_file', payload.file, payload.file.name);
      formData.append('key', PAGE_LAYOUT_TEMPLATE_KEY);
      formData.append('checkoutflow_id', this.checkoutflow.id);
      api
        .uploadImageCheckoutFlow(formData)
        .then((response) => {
          this.onBlockPropsUpdate({
            [payload.prop || 'src']: response.url,
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('close_edit');
    },
    refreshPage() {
      EventBus.$emit('checkoutflow.refresh');
    },
    fetchPreview() {
      if (this.isVisualEditorEnabled) {
        return;
      }
      const payload = {
        checkoutflow_uuid: this.checkoutflow.uuid,
        template_id: this.template.id,
      };

      api
        .getLandingPageTemplatePreview(
          payload,
          this.$store.getters.currentAccountSubdomain
        )
        .then((response) => {
          this.$nextTick(() => {
            if (
              this.$store.getters.featureFlags.landingPageEditDesignUrlRewrite
            ) {
              try {
                response = updateLandingPageURL(response);
              } catch {
                // URL rewrite failed; use unmodified preview response
              }
            }
            this.iframeReady = false;
            const iframe = document.getElementById('iframe');
            iframe?.contentWindow.document.open();
            iframe?.contentWindow.document.write(response);
            iframe?.contentWindow.document.close();
          });
        });
    },
    saveDetails() {
      this.syncLayoutIntoFormFields();
      const payload = {
        settings: {
          template: this.formFields,
        },
      };
      if (this.isVisualEditorEnabled) {
        payload.settings.name = this.pageCopy.name;
        payload.settings.description = this.pageCopy.description;
        payload.settings.button_text = this.pageCopy.button_text;
        payload.settings.button_color = this.pageCopy.button_color;
        payload.settings.email = this.pageCopy.email;
        payload.settings.phone = this.pageCopy.phone;
      }
      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          if (this.isVisualEditorEnabled) {
            this.refreshPage();
          }
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    clearImage(key) {
      this.applyDocumentChange(() => {
        this.formFields = {
          ...this.formFields,
          [key]: '',
        };
        this.fieldErrors = {
          ...this.fieldErrors,
          [key]: '',
        };
      });
      this.fieldEdited();
    },
    changeLogo(payload) {
      const key = payload.data.key;

      const formData = new FormData();
      formData.append('image_file', payload.file, payload.file.name);
      formData.append('key', key);
      formData.append('checkoutflow_id', this.checkoutflow.id);

      api
        .uploadImageCheckoutFlow(formData)
        .then((response) => {
          const previousUrl = this.formFields[key];
          this.applyDocumentChange(() => {
            this.formFields = {
              ...this.formFields,
              [key]: response.url,
            };
          });
          if (this.isVisualEditorEnabled) {
            return;
          }
          return api
            .updateCheckoutFlow(
              {
                settings: {
                  template: this.formFields,
                },
              },
              this.checkoutflow.id
            )
            .catch((err) => {
              this.formFields = {
                ...this.formFields,
                [key]: previousUrl,
              };
              throw err;
            });
        })
        .then(() => {
          if (this.isVisualEditorEnabled) {
            return;
          }
          this.fetchPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal.show {
  position: fixed;
  top: 3.25rem;
  right: 0;
  bottom: 0;
  left: 0;
  height: auto;
  margin: 0;
}

.modal.show.below-growth-hub-nav {
  top: 4rem;
}

.modal-dialog {
  max-width: 100%;
  height: 100%;
  margin: 0;
}

.modal-content {
  height: 100%;
  border-radius: 0;
  display: flex;
  flex-direction: column;
}

.modal-body {
  padding: 0;
  max-height: none !important;
  flex: 1;
  min-height: 0;
}

.modal .modal-content .modal-header {
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
  flex-shrink: 0;
}

.header-actions {
  display: flex;
  align-items: center;
}

.history-actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-right: 0.75rem;
}

.history-redo-icon {
  transform: scaleX(-1);
}

.modal-body > .modal-container > .bb-aside {
  height: 100%;
  min-height: 0;
  padding: 1.5rem;
}

.modal-body > .modal-container > .bb-main {
  height: 100%;
  min-height: 0;
}

.heading {
  font-size: 0.75rem;
  line-height: 1.33;
  color: #617080;
  margin-bottom: 2.5rem;
}

.preview {
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  max-height: calc(100% - 4rem);
  min-height: 36rem;
}

.visual-editor .preview {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  align-items: stretch;
}

.visual-editor .preview > * {
  flex-shrink: 0;
}

.preview .bb-aside {
  display: flex;
  align-items: center;
  padding: 100px 60px;
}

.preview .bb-main {
  padding-right: 0px;
  padding-left: 0px;
  background-position: 447px 50%;
  background-repeat: no-repeat;
  background-attachment: fixed;
}

.paragraph {
  color: #777;
  font-size: 1rem;
  line-height: 150%;
}

.right-side {
  background-size: cover;
  background-repeat: no-repeat;
  background-repeat: fixed;
  background-image: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0.5),
    rgba(0, 0, 0, 0.5)
  );
  display: flex;
  justify-content: center;
  align-items: center;
}

.right-side > .widget {
  width: 15rem;
  height: 10rem;
  background-color: white;
}

.widget .bb-card {
  width: 100%;
  .bb-card__body {
    padding-bottom: 0;
  }
}

.widget .name {
  font-size: 1.125rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
  margin-bottom: 0.5rem;
}

.widget .description {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(0, 21, 42);
  margin-bottom: 1.5rem;
}

.widget .pricing {
  margin-bottom: 2.5rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.widget .pricing .old {
  text-decoration: line-through;
  color: rgb(97, 112, 128);
  margin-right: 0.5rem;
}

.widget .footer {
  margin-top: 1rem;
  padding: 1rem;
  background-color: var(--xpl-color-background-lm);
  font-size: 0.625rem;
  font-weight: 700;
  color: rgb(97, 112, 128);
  text-align: center;
  margin-right: -20px;
  margin-left: -20px;
}

.widget .footer a {
  color: #2e4457;
  text-decoration: underline;
}

.display-caption.subdued {
  line-height: 1.25rem;
}

.preview-rendering * {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.preview-rendering {
  width: 100%;
  max-width: 100%;
  margin-right: auto;
  margin-left: auto;
  transition: all 300ms ease-in-out;
  /*pointer-events: none !important;*/
}

iframe.preview-rendering {
  display: block;
  margin-left: auto;
  margin-right: auto;
  border: none;
  width: 100%;
  height: auto;
  overflow: hidden;
  overflow-y: scroll;
  height: 40rem;
}

iframe.preview-rendering.mobile {
  max-width: 320px;
}

.browser-container {
  display: -webkit-box;
  display: -webkit-flex;
  display: -ms-flexbox;
  display: flex;
  height: 45px;
  padding-top: 10px;
  padding-bottom: 10px;
  -webkit-box-pack: justify;
  -webkit-justify-content: space-between;
  -ms-flex-pack: justify;
  justify-content: space-between;
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
  background-color: #dee1e6;
}

.circles {
  height: 100%;
  display: -webkit-box;
  display: -webkit-flex;
  display: -ms-flexbox;
  display: flex;
  padding-right: 20px;
  padding-left: 20px;
  -webkit-box-align: center;
  -webkit-align-items: center;
  -ms-flex-align: center;
  align-items: center;
}

.circles .circle {
  width: 10px;
  height: 10px;
  margin-right: 10px;
  border-radius: 100px;
  background-color: #fff;
}

.input {
  height: 100%;
  min-width: 60%;
  border-radius: 40px;
  background-color: hsla(0, 0%, 100%, 0.54);
}

.modal-body > .modal-container {
  height: 100%;
}

.modal-body > .modal-container.visual-editor {
  display: flex;
  height: 100%;
}

.side-width,
.inspector-col {
  width: 20%;
  min-width: 16rem;
  max-width: 22rem;
  overflow-x: hidden;
  overflow-y: auto;
}

.palette-col {
  min-width: 14rem;
  max-width: 16rem;
  height: 100%;
  min-height: 0;
  padding: 1.5rem;
  overflow: visible;
}

.iframe-wrap {
  position: relative;
}

.drop-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
}
</style>
<style lang="scss">
/* Apollo hardcodes .xpl-input-color__display to 280px / min-width 200px.
   Stretch the trigger to the host; leave the popover menu and flex display alone. */
.inspector-col xpl-input.xpl-input--color,
.inspector-col xpl-input[type='color'],
.inspector-col xpl-input.xpl-input--color xpl-input-color,
.inspector-col xpl-input.xpl-input--color xpl-popover,
.inspector-col xpl-input.xpl-input--color .xpl-popover,
.inspector-col xpl-input.xpl-input--color [slot='trigger'],
.inspector-col xpl-input.xpl-input--color > xpl-input-color xpl-popover span[role='button'] {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

.inspector-col .xpl-input-color__display {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
</style>
