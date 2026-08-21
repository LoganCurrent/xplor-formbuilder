<template>
  <div
    class="design-canvas"
    :style="{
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
    <div class="page-surface">
      <div
        class="insert-gap page-gap"
        :class="{ open: isPageGapOpen(null) }"
        @click.stop="onPageGapClick(null)"
      >
        <div class="insert-gap-inner">
          <LandingPageInsertGhost
            v-if="isPageGapOpen(null)"
            :type="ghostType"
            :block="draggingBlock"
            :settings="settings"
            :formatted-price="formattedPrice"
            :page-font="pageFontLabel"
          />
        </div>
      </div>
      <div
        v-for="(row, rowIndex) in pageRows"
        :key="'row-' + rowIndex"
        class="page-row"
      >
        <template v-for="(item, itemIndex) in row" :key="item.id">
          <div
            v-if="itemIndex > 0 && isSectionPair(row, itemIndex)"
            class="section-splitter"
            @pointerdown.stop="
              onSplitterDown($event, row[itemIndex - 1], item)
            "
          />
          <div
            class="page-item"
            :class="{
              'canvas-section': item.type === 'section',
              selected: selectedBlockId === item.id,
              'drop-left': isPageItemDropSide(item.id, 'left'),
              'drop-right': isPageItemDropSide(item.id, 'right'),
              'drop-before': isPageItemDropSide(item.id, 'before'),
              'drop-after': isPageItemDropSide(item.id, 'after'),
            }"
            :data-page-block-id="item.id"
            :data-section-id="item.type === 'section' ? item.id : null"
            :style="pageItemStyle(item)"
            :draggable="item.type === 'section' && canDragBlock(item)"
            @dragstart="onBlockDragStart($event, item)"
            @dragend="onBlockDragEnd($event)"
            @dragover.prevent="onSectionDragOver"
            @drop.prevent.stop="onCanvasDropEvent"
            @mousemove="onCanvasPointer"
            @click.capture="onPageItemClickCapture(item, $event)"
            @click.stop="$emit('select', item.id)"
          >
            <button
              v-if="showsRemoveButton(item)"
              type="button"
              class="block-remove page-item-remove"
              aria-label="Remove component"
              draggable="false"
            @click.stop="onRemoveBlock(item.id)"
            @pointerdown.stop
            @mousedown.stop
            @dragstart.stop.prevent
            >
              ×
            </button>
            <button
              v-if="item.type === 'section' && selectedBlockId === item.id"
              type="button"
              class="section-resize-handle"
              aria-label="Resize section height"
              draggable="false"
              @pointerdown.stop="onSectionHeightResizeDown($event, item)"
              @mousedown.stop
              @dragstart.stop.prevent
              @click.stop
            />
            <div
              v-for="card in cardsOf(item)"
              :key="card.id"
              class="canvas-card"
              :class="{
                selected: selectedBlockId === card.id,
                'row-dragging':
                  hideDragSource && draggingBlockId === card.id,
                'canvas-card--stretch': cardVerticalAlign(card) === 'stretch',
                'drop-left': isPageItemDropSide(card.id, 'left'),
                'drop-right': isPageItemDropSide(card.id, 'right'),
                'drop-before': isPageItemDropSide(card.id, 'before'),
                'drop-after': isPageItemDropSide(card.id, 'after'),
              }"
              :data-card-id="card.id"
              :style="cardBoxStyle(card, item)"
              :draggable="canDragBlock(card)"
              @dragstart.stop="onBlockDragStart($event, card)"
              @dragend="onBlockDragEnd($event)"
              @dragover.prevent.capture="onCanvasPointer"
              @drop.prevent.stop="onCanvasDropEvent"
              @mousemove="onCanvasPointer"
              @click.stop="onCardChromeClick(card)"
            >
              <button
                v-if="showsRemoveButton(card)"
                type="button"
                class="block-remove"
                aria-label="Remove component"
                draggable="false"
            @click.stop="onRemoveBlock(card.id)"
            @pointerdown.stop
            @mousedown.stop
            @dragstart.stop.prevent
              >
                ×
              </button>
              <template v-if="selectedBlockId === card.id">
                <button
                  v-for="handle in cardResizeHandles"
                  :key="handle.edge"
                  type="button"
                  class="card-resize-handle"
                  :class="handle.className"
                  :aria-label="handle.label"
                  draggable="false"
                  @pointerdown.stop="onCardFrameResizeDown($event, card, handle.edge)"
                  @mousedown.stop
                  @dragstart.stop.prevent
                  @click.stop
                />
              </template>
      <template v-for="row in contentRows(card.children)" :key="row.block.id">
      <div
        v-if="isPinGroupStart(card.children, row.block.id)"
        class="insert-gap"
        data-stack-end
        :class="{ open: isGapOpen(row.gapId, card.id) }"
        @click.stop="onDropZoneClick(row.gapId, card.id, $event, false)"
      >
        <div class="insert-gap-inner">
          <LandingPageInsertGhost
            v-if="isGapOpen(row.gapId, card.id)"
            :type="ghostType"
            :block="draggingBlock"
            :settings="settings"
            :formatted-price="formattedPrice"
            :page-font="pageFontLabel"
          />
        </div>
      </div>
      <div
        class="canvas-row"
        :class="{
          'row-dragging': hideDragSource && draggingBlockId === row.block.id,
          'canvas-row--pin-end': isPinnedToBottom(row.block),
          'canvas-row--pin-end-start': isPinGroupStart(
            card.children,
            row.block.id
          ),
        }"
      >
        <div
          class="insert-gap"
          :data-pin-entry="
            isPinGroupStart(card.children, row.block.id) ? 'true' : undefined
          "
          :class="{
            open: isGapOpen(row.gapId, card.id, {
              pin: isPinnedToBottom(row.block),
            }),
          }"
          @click.stop="
            onDropZoneClick(
              row.gapId,
              card.id,
              $event,
              isPinnedToBottom(row.block)
            )
          "
        >
          <div class="insert-gap-inner">
            <LandingPageInsertGhost
              v-if="
                isGapOpen(row.gapId, card.id, {
                  pin: isPinnedToBottom(row.block),
                })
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
            locked: row.block.locked,
            editing: isEditing(row.block),
            dragging: draggingBlockId === row.block.id,
            selected: selectedBlockId === row.block.id,
            'block-shell--checkout':
              row.block.type === 'system.checkoutPackage',
            'block-shell--field': usesContentWidth(row.block.type),
          }"
          :data-block-id="row.block.id"
          :style="alignStyle(row.block)"
          :draggable="canDragBlock(row.block)"
          @dragstart.stop="onBlockDragStart($event, row.block)"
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
            @pointerdown.stop
            @mousedown.stop
            @dragstart.stop.prevent
          >
            ×
          </button>
          <template v-if="showsContentWidthResize(row.block)">
            <button
              v-for="handle in contentResizeHandles"
              :key="handle.edge"
              type="button"
              class="card-resize-handle"
              :class="handle.className"
              :aria-label="handle.label"
              draggable="false"
              @pointerdown.stop="
                onContentResizeDown($event, row.block, handle.edge)
              "
              @mousedown.stop
              @dragstart.stop.prevent
              @click.stop
            />
          </template>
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
            :style="textStyle(row.block, { fontSize: 16, fontWeight: 600 })"
          >
            {{
              settings.globalLimit
                ? 'Limited availability'
                : 'Remaining (hidden until a limit is set)'
            }}
          </div>
          <div
            v-else-if="row.block.type === 'system.checkoutPackage'"
            class="checkout-package"
          >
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
                  'canvas-row--pin-end':
                    colRow.block.type === 'system.checkoutPackage',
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
                    selected: selectedBlockId === colRow.block.id,
                    'block-shell--checkout':
                      colRow.block.type === 'system.checkoutPackage',
                    'block-shell--field': usesContentWidth(colRow.block.type),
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
                    @pointerdown.stop
                    @mousedown.stop
                    @dragstart.stop.prevent
                  >
                    x
                  </button>
                  <template v-if="showsContentWidthResize(colRow.block)">
                    <button
                      v-for="handle in contentResizeHandles"
                      :key="handle.edge"
                      type="button"
                      class="card-resize-handle"
                      :class="handle.className"
                      :aria-label="handle.label"
                      draggable="false"
                      @pointerdown.stop="
                        onContentResizeDown($event, colRow.block, handle.edge)
                      "
                      @mousedown.stop
                      @dragstart.stop.prevent
                      @click.stop
                    />
                  </template>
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
      </template>
      <div
        class="insert-gap"
        :class="{ open: isGapOpen(trailingId(card.children), card.id) }"
        @click.stop="onDropZoneClick(trailingId(card.children), card.id, $event, false)"
      >
        <div class="insert-gap-inner">
          <LandingPageInsertGhost
            v-if="isGapOpen(trailingId(card.children), card.id)"
            :type="ghostType"
            :block="draggingBlock"
            :settings="settings"
            :formatted-price="formattedPrice"
            :page-font="pageFontLabel"
          />
        </div>
      </div>
      <div
        v-if="!hasPinnedCardChildren(card.children)"
        class="canvas-pin-group"
        data-pin-group
      >
        <div
          class="insert-gap"
          data-pin-entry
          :class="{
            open: isGapOpen(trailingId(card.children), card.id, { pin: true }),
          }"
          @click.stop="
            onDropZoneClick(
              trailingId(card.children),
              card.id,
              $event,
              true
            )
          "
        >
          <div class="insert-gap-inner">
            <LandingPageInsertGhost
              v-if="
                isGapOpen(trailingId(card.children), card.id, { pin: true })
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
            </div>
          </div>
        </template>
      </div>
      <div
        class="insert-gap page-gap"
        :class="{ open: isPageGapOpen(trailingPageId) }"
        @click.stop="onPageGapClick(trailingPageId)"
      >
        <div class="insert-gap-inner">
          <LandingPageInsertGhost
            v-if="isPageGapOpen(trailingPageId)"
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
  CHECKOUT_CARD_ID,
  CUSTOM_CARD,
  CUSTOM_COLUMNS,
  CUSTOM_SECTION,
  MIN_SECTION_HEIGHT,
  canDropInColumn,
  cardChromeStyle,
  cardRowAlign,
  cardVerticalAlign,
  checkoutCtaSizeStyle,
  contentSizeStyle,
  findBlock,
  findCheckoutCard,
  findPageContainerId,
  isCardLastInRow,
  isCardPairedInSection,
  isContentBlockType,
  isCustomBlockType,
  isEmptyEditableText,
  isPinGroupStart,
  isPinnedToBottom,
  lastUnpinnedId,
  isSectionRowFull,
  isSystemContentType,
  nearestDropSlot,
  paddingStyleFromBlock,
  pageLayoutRows,
  plainTextFromHtml,
  sanitizeInlineHtml,
  sectionBackgroundStyle,
  sectionMinHeight,
  sectionWidth,
  spacingStyleFromBlock,
  usesContentWidth,
} from '@/utils/landingPageLayout';
import {
  cssFontFamily,
  googleFontHref,
  pageFontLabel,
} from '@/utils/landingPageFonts';
import LandingPageCanvasLeaf from '@/components/CheckoutFlows/LandingPageCanvasLeaf.vue';
import LandingPageInsertGhost from '@/components/CheckoutFlows/LandingPageInsertGhost.vue';
import LandingPageDragPreview from '@/components/CheckoutFlows/LandingPageDragPreview.vue';

const CARD_RESIZE_HANDLES = [
  {
    edge: 'right',
    className: 'card-resize-handle--width card-resize-handle--right',
    label: 'Resize card width',
  },
  {
    edge: 'left',
    className: 'card-resize-handle--width card-resize-handle--left',
    label: 'Resize card width from left',
  },
  {
    edge: 'bottom',
    className: 'card-resize-handle--height card-resize-handle--bottom',
    label: 'Resize card height',
  },
  {
    edge: 'top',
    className: 'card-resize-handle--height card-resize-handle--top',
    label: 'Resize card height from top',
  },
  {
    edge: 'se',
    className: 'card-resize-handle--corner card-resize-handle--se',
    label: 'Resize card diagonally',
  },
  {
    edge: 'sw',
    className: 'card-resize-handle--corner card-resize-handle--sw',
    label: 'Resize card diagonally from bottom left',
  },
  {
    edge: 'ne',
    className: 'card-resize-handle--corner card-resize-handle--ne',
    label: 'Resize card diagonally from top right',
  },
  {
    edge: 'nw',
    className: 'card-resize-handle--corner card-resize-handle--nw',
    label: 'Resize card diagonally from top left',
  },
];

const CONTENT_RESIZE_HANDLES = [
  {
    edge: 'right',
    className: 'card-resize-handle--width card-resize-handle--right',
    label: 'Resize text width',
  },
  {
    edge: 'left',
    className: 'card-resize-handle--width card-resize-handle--left',
    label: 'Resize text width from left',
  },
  {
    edge: 'bottom',
    className: 'card-resize-handle--height card-resize-handle--bottom',
    label: 'Resize text height',
  },
  {
    edge: 'top',
    className: 'card-resize-handle--height card-resize-handle--top',
    label: 'Resize text height from top',
  },
  {
    edge: 'se',
    className: 'card-resize-handle--corner card-resize-handle--se',
    label: 'Resize text diagonally',
  },
  {
    edge: 'sw',
    className: 'card-resize-handle--corner card-resize-handle--sw',
    label: 'Resize text diagonally from bottom left',
  },
  {
    edge: 'ne',
    className: 'card-resize-handle--corner card-resize-handle--ne',
    label: 'Resize text diagonally from top right',
  },
  {
    edge: 'nw',
    className: 'card-resize-handle--corner card-resize-handle--nw',
    label: 'Resize text diagonally from top left',
  },
];

const BLOCK_TYPE_LABELS = {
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
      activeListDrop: null,
      hideDragSource: false,
      droppedOnCanvas: false,
      justDragged: false,
      hideDragTimer: null,
      lastDropPoint: null,
      splitterDrag: null,
      activePageDrop: null,
      pinBandLatched: false,
      pinBandCardId: null,
      activeFormats: {
        bold: false,
        italic: false,
        underline: false,
        strikeThrough: false,
      },
      contentResizePreview: null,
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
    contentResizeHandles() {
      return CONTENT_RESIZE_HANDLES;
    },
    cardResizeHandles() {
      return CARD_RESIZE_HANDLES;
    },
    pageRows() {
      return pageLayoutRows(this.layout.blocks || []);
    },
    trailingPageId() {
      const blocks = this.layout.blocks || [];
      return blocks.length ? blocks[blocks.length - 1].id : null;
    },
    canvasRows() {
      return this.contentRows(this.checkoutCardChildren);
    },
    checkoutCardChildren() {
      const card = findCheckoutCard(this.layout);
      return card?.children || [];
    },
    trailingGapId() {
      return this.trailingId(this.checkoutCardChildren);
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
          (block.children || []).forEach((child) => walk([child]));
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
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      this.activeListDrop = null;
      this.activePageDrop = null;
      this.pinBandLatched = false;
      this.pinBandCardId = null;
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
    usesContentWidth,
    isPinnedToBottom,
    isPinGroupStart,
    lastUnpinnedId,
    isGapOpen(gapId, parentId, options) {
      const listParent =
        parentId || findCheckoutCard(this.layout)?.id || null;
      if (
        this.ghostType === CUSTOM_CARD ||
        this.ghostType === CUSTOM_SECTION
      ) {
        return false;
      }
      if (!this.isDropArmed || this.activeColumnDrop || this.activePageDrop) {
        return false;
      }
      const pin = Boolean(options?.pin);
      if (this.activeListDrop) {
        return (
          this.activeListDrop.parentId === listParent &&
          this.activeListDrop.afterId === gapId &&
          Boolean(this.activeListDrop.pinToBottom) === pin
        );
      }
      return this.activeAfterId === gapId && !pin;
    },
    isPageGapOpen(afterId) {
      if (
        !this.isDropArmed ||
        (this.ghostType !== CUSTOM_CARD && this.ghostType !== CUSTOM_SECTION) ||
        this.activeColumnDrop ||
        this.activePageDrop
      ) {
        return false;
      }
      if (this.activeListDrop) {
        return (
          this.activeListDrop.parentId == null &&
          this.activeListDrop.afterId === afterId
        );
      }
      return afterId === this.trailingPageId || afterId == null;
    },
    isPageItemDropSide(id, side) {
      return (
        this.isDropArmed &&
        this.activePageDrop &&
        this.activePageDrop.neighborId === id &&
        this.activePageDrop.side === side
      );
    },
    isCardPinDrop(cardId) {
      return Boolean(
        this.isDropArmed &&
          this.activeListDrop?.pinToBottom &&
          this.activeListDrop.parentId === cardId
      );
    },
    sectionRowTarget(neighborId, side) {
      if (side === 'before') {
        return {
          afterId: this.previousPageSiblingId(neighborId),
          side: 'before',
          neighborId,
        };
      }
      return { afterId: neighborId, side: 'after', neighborId };
    },
    sectionHorizontalSide(neighborId, side, rect, clientY) {
      if (
        (side === 'left' || side === 'right') &&
        isSectionRowFull(this.layout, neighborId)
      ) {
        const remap =
          rect && typeof clientY === 'number'
            ? clientY < rect.top + rect.height / 2
              ? 'before'
              : 'after'
            : 'after';
        return this.sectionRowTarget(neighborId, remap);
      }
      return { afterId: neighborId, side, neighborId };
    },
    contentRows(blocks) {
      const rows = [];
      let gapId = null;
      for (const block of blocks || []) {
        rows.push({ gapId, block });
        gapId = block.id;
      }
      return rows;
    },
    trailingId(blocks) {
      if (!blocks || !blocks.length) {
        return null;
      }
      return blocks[blocks.length - 1].id;
    },
    hasPinnedCardChildren(blocks) {
      return (blocks || []).some((block) => isPinnedToBottom(block));
    },
    cardsOf(item) {
      if (!item) {
        return [];
      }
      if (item.type === CUSTOM_SECTION) {
        return item.children || [];
      }
      if (item.type === CUSTOM_CARD) {
        return [item];
      }
      return [];
    },
    isSectionPair(row, itemIndex) {
      const previous = row[itemIndex - 1];
      const current = row[itemIndex];
      return (
        previous?.type === CUSTOM_SECTION && current?.type === CUSTOM_SECTION
      );
    },
    pageItemStyle(item) {
      if (item.type === CUSTOM_SECTION) {
        const width = sectionWidth(item);
        const minHeight = sectionMinHeight(item);
        return {
          ...sectionBackgroundStyle(item),
          flex: `0 0 ${width}%`,
          width: `${width}%`,
          maxWidth: `${width}%`,
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'stretch',
          alignContent: 'stretch',
          alignSelf: 'stretch',
          rowGap: '16px',
          columnGap: '0',
          minHeight: `${minHeight}px`,
          boxSizing: 'border-box',
        };
      }
      return {
        width: 'auto',
        maxWidth: '100%',
        marginLeft: 'auto',
        marginRight: 'auto',
      };
    },
    cardBoxStyle(card, section) {
      const inSection = section?.type === CUSTOM_SECTION;
      const children = inSection ? section.children || [] : [];
      const paired = inSection && isCardPairedInSection(children, card.id);
      return cardChromeStyle(card, {
        inSection,
        paired,
        lastInRow: inSection && isCardLastInRow(children, card.id),
        rowAlign: paired ? cardRowAlign(children, card.id) : undefined,
      });
    },
    cardVerticalAlign,
    onCardChromeClick(card) {
      this.$emit('select', card.id);
    },
    onPageItemClickCapture(_item, event) {
      if (this.justDragged) {
        return;
      }
      if (this.armedType !== CUSTOM_CARD && this.armedType !== CUSTOM_SECTION) {
        return;
      }
      event.stopPropagation();
      this.placeArmedAtPoint(event);
    },
    placeArmedAtPoint(event) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      if (typeof event?.clientX !== 'number') {
        return;
      }
      this.emitResolvedDrop(event, this.resolveDropTarget(event.clientX, event.clientY));
    },
    onPageGapClick(afterId) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      if (this.armedType !== CUSTOM_CARD && this.armedType !== CUSTOM_SECTION) {
        return;
      }
      this.activeListDrop = null;
      this.$emit('drop', { afterId, type: this.armedType });
    },
    onSplitterDown(event, left, right) {
      event.preventDefault();
      const rowEl = event.currentTarget?.parentElement;
      if (!rowEl || typeof window === 'undefined') {
        return;
      }
      const onMove = (moveEvent) => {
        const rect = rowEl.getBoundingClientRect();
        if (!rect.width) {
          return;
        }
        const percent = ((moveEvent.clientX - rect.left) / rect.width) * 100;
        this.$emit('resize-sections', {
          leftId: left.id,
          rightId: right.id,
          leftPercent: percent,
        });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.splitterDrag = null;
        this.$emit('resize-end');
      };
      this.splitterDrag = { leftId: left.id, rightId: right.id };
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    sectionContentFloor(sectionEl) {
      if (!sectionEl) {
        return MIN_SECTION_HEIGHT;
      }
      const style =
        typeof window !== 'undefined' ? window.getComputedStyle(sectionEl) : null;
      const paddingTop = parseFloat(style?.paddingTop) || 0;
      const paddingBottom = parseFloat(style?.paddingBottom) || 0;
      const cards = Array.from(sectionEl.children || []).filter((child) =>
        child.classList?.contains('canvas-card')
      );
      if (!cards.length) {
        return MIN_SECTION_HEIGHT;
      }
      let minTop = Infinity;
      let maxBottom = -Infinity;
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        minTop = Math.min(minTop, rect.top);
        maxBottom = Math.max(maxBottom, rect.bottom);
      });
      const content = Math.max(0, maxBottom - minTop);
      return Math.max(
        MIN_SECTION_HEIGHT,
        Math.ceil(content + paddingTop + paddingBottom)
      );
    },
    onSectionHeightResizeDown(event, section) {
      event.preventDefault();
      const sectionEl = event.currentTarget?.closest?.('[data-page-block-id]');
      if (!sectionEl || typeof window === 'undefined') {
        return;
      }
      const startRect = sectionEl.getBoundingClientRect();
      const startY = event.clientY;
      const contentFloor = this.sectionContentFloor(sectionEl);
      const startHeight = Math.max(
        MIN_SECTION_HEIGHT,
        contentFloor,
        startRect.height
      );
      const onMove = (moveEvent) => {
        const nextHeight = Math.max(
          contentFloor,
          Math.round(startHeight + (moveEvent.clientY - startY))
        );
        this.$emit('resize-section-height', {
          sectionId: section.id,
          height: nextHeight,
        });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.$emit('resize-end');
      };
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    onCardResizeDown(event, card, _inSection, edge = 'right') {
      this.onCardFrameResizeDown(event, card, edge);
    },
    onCardFrameResizeDown(event, card, edge = 'right') {
      event.preventDefault();
      const cardEl = event.currentTarget?.closest?.('.canvas-card');
      const parentEl = cardEl?.parentElement;
      if (!cardEl || !parentEl || typeof window === 'undefined') {
        return;
      }
      const startRect = cardEl.getBoundingClientRect();
      const resizeLeft = edge === 'left' || edge === 'nw' || edge === 'sw';
      const resizeRight = edge === 'right' || edge === 'ne' || edge === 'se';
      const resizeTop = edge === 'top' || edge === 'nw' || edge === 'ne';
      const resizeBottom = edge === 'bottom' || edge === 'sw' || edge === 'se';
      const onMove = (moveEvent) => {
        const parentRect = parentEl.getBoundingClientRect();
        const props = {};
        if ((resizeLeft || resizeRight) && parentRect.width) {
          const newPx = Math.max(
            160,
            resizeLeft
              ? startRect.right - moveEvent.clientX
              : moveEvent.clientX - startRect.left
          );
          props.width = Math.round(
            Math.min(100, Math.max(20, (newPx / parentRect.width) * 100))
          );
        }
        if (resizeTop || resizeBottom) {
          const parentHeight = parentRect.height || startRect.height;
          if (parentHeight) {
            const newPx = Math.max(
              0,
              resizeTop
                ? startRect.bottom - moveEvent.clientY
                : moveEvent.clientY - startRect.top
            );
            props.minHeight = Math.min(
              100,
              Math.max(0, Math.round((newPx / parentHeight) * 100))
            );
            if (
              cardVerticalAlign(card) === 'stretch' &&
              props.minHeight < 100
            ) {
              props.verticalAlign = 'top';
            }
          }
        }
        if (Object.keys(props).length) {
          this.$emit('update-block-props', {
            id: card.id,
            props,
          });
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.$emit('resize-end');
      };
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    showsContentWidthResize(block) {
      return (
        Boolean(block) &&
        this.selectedBlockId === block.id &&
        usesContentWidth(block.type)
      );
    },
    onContentResizeDown(event, block, edge = 'right') {
      event.preventDefault();
      const shell = event.currentTarget?.closest?.('.block-shell');
      const parentEl = shell?.parentElement;
      if (!shell || !parentEl || typeof window === 'undefined') {
        return;
      }
      const startRect = shell.getBoundingClientRect();
      const parentRect = parentEl.getBoundingClientRect();
      const resizeLeft = edge === 'left' || edge === 'nw' || edge === 'sw';
      const resizeRight = edge === 'right' || edge === 'ne' || edge === 'se';
      const resizeTop = edge === 'top' || edge === 'nw' || edge === 'ne';
      const resizeBottom = edge === 'bottom' || edge === 'sw' || edge === 'se';
      const onMove = (moveEvent) => {
        const preview = {};
        const props = {};
        if (resizeTop || resizeBottom) {
          const newPx = Math.max(
            8,
            resizeTop
              ? startRect.bottom - moveEvent.clientY
              : moveEvent.clientY - startRect.top
          );
          preview.minHeight = `${newPx}px`;
          props.minHeight = Math.round(newPx);
        }
        if ((resizeLeft || resizeRight) && parentRect.width) {
          const newPx = Math.min(
            parentRect.width,
            Math.max(
              parentRect.width * 0.01,
              resizeLeft
                ? startRect.right - moveEvent.clientX
                : moveEvent.clientX - startRect.left
            )
          );
          preview.width = `${newPx}px`;
          preview.maxWidth = '100%';
          preview.flexShrink = '0';
          props.width = Math.round(
            Math.min(100, Math.max(1, (newPx / parentRect.width) * 100))
          );
        }
        this.contentResizePreview = { id: block.id, style: preview };
        this.$emit('update-block-props', { id: block.id, props });
      };
      const onUp = () => {
        this.contentResizePreview = null;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        this.$emit('resize-end');
      };
      event.currentTarget?.setPointerCapture?.(event.pointerId);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    onCardHeightResizeDown(event, card, edge = 'bottom') {
      this.onCardFrameResizeDown(event, card, edge);
    },
    isColumnGapOpen(parentId, columnIndex, afterId) {
      if (this.ghostType === CUSTOM_CARD || this.ghostType === CUSTOM_SECTION) {
        return false;
      }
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
      const style = {
        textAlign: this.blockAlign(block),
        ...spacing,
      };
      if (usesContentWidth(block.type)) {
        Object.assign(style, contentSizeStyle(block), {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        });
      }
      const preview = this.contentResizePreview;
      if (preview && preview.id === block.id) {
        Object.assign(style, preview.style);
      }
      return style;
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
    imageStyle() {
      return {
        width: '100%',
        height: 'auto',
        display: 'block',
      };
    },
    buttonStyle(block) {
      return {
        backgroundColor: this.prop(block, 'backgroundColor', '#00152A'),
        color: this.prop(block, 'color', '#FFFFFF'),
        fontSize: `${this.prop(block, 'fontSize', 16)}px`,
        fontFamily: cssFontFamily(this.resolvedFontFamily(block)),
        fontWeight: this.prop(block, 'fontWeight', 600),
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
        ...paddingStyleFromBlock(block),
      };
    },
    checkoutButtonStyle(block) {
      return {
        backgroundColor: this.settings.button_color || '#00152A',
        borderColor: this.settings.button_color || '#00152A',
        color: this.prop(block, 'color', '#FFFFFF'),
        fontSize: `${this.prop(block, 'fontSize', 16)}px`,
        fontFamily: cssFontFamily(this.resolvedFontFamily(block)),
        fontWeight: this.prop(block, 'fontWeight', 600),
        ...checkoutCtaSizeStyle(block),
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
      if (!block || isSystemContentType(block.type)) {
        return false;
      }
      if (block.type === CUSTOM_CARD || block.type === CUSTOM_SECTION) {
        return true;
      }
      return isCustomBlockType(block.type) && !block.locked;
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
      if (this.armedType || this.draggingType) {
        return false;
      }
      const draggingOther =
        this.draggingBlockId && this.draggingBlockId !== block.id;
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
    cardDropSlots(cardId) {
      if (!cardId) {
        return [];
      }
      const extras = { parentId: cardId };
      const card = this.$el?.querySelector?.(`[data-card-id="${cardId}"]`);
      const children = findBlock(this.layout, cardId)?.children || [];
      const movingId = this.draggingBlockId;
      const unpinned = this.measuredShells(
        `[data-card-id="${cardId}"] .canvas-row:not(.canvas-row--pin-end) [data-block-id]`,
        'data-block-id'
      );
      const pinned = this.measuredShells(
        `[data-card-id="${cardId}"] .canvas-row--pin-end [data-block-id]`,
        'data-block-id'
      );
      const slots = unpinned.length
        ? this.slotsFromShells(unpinned, extras)
        : [];
      const rect = card?.getBoundingClientRect?.();
      if (!rect) {
        return slots;
      }
      const midX = (rect.left + rect.right) / 2;
      if (!slots.length) {
        slots.push({
          afterId: null,
          x: midX,
          y: rect.top + Math.min(12, rect.height / 2),
          ...extras,
        });
      }
      const pinAfter = lastUnpinnedId(children, movingId);
      const pinGroup =
        card.querySelector?.('[data-pin-group]') ||
        card.querySelector?.('.canvas-row--pin-end-start');
      const pinTop = pinGroup?.getBoundingClientRect?.().top;
      slots.push({
        afterId: pinAfter,
        pinToBottom: true,
        x: midX,
        y: Number.isFinite(pinTop) ? pinTop : rect.bottom,
        ...extras,
      });
      if (pinned.length) {
        const pinSlots = this.slotsFromShells(pinned, {
          ...extras,
          pinToBottom: true,
        });
        slots.push(
          ...pinSlots.slice(1).filter((slot) => {
            const after = children.find((child) => child.id === slot.afterId);
            return after && after.type !== 'system.checkoutPackage';
          })
        );
      }
      return slots;
    },
    sectionDropSlots(sectionId) {
      const extras = { parentId: sectionId };
      const inner = this.measuredShells(
        `[data-section-id="${sectionId}"] [data-card-id]`,
        'data-card-id'
      );
      if (inner.length) {
        return this.slotsFromShells(inner, extras);
      }
      const section = this.$el?.querySelector?.(
        `[data-section-id="${sectionId}"]`
      );
      const rect = section?.getBoundingClientRect?.();
      if (!rect) {
        return [];
      }
      return [
        {
          afterId: null,
          x: (rect.left + rect.right) / 2,
          y: rect.top + Math.min(12, rect.height / 2),
          ...extras,
        },
      ];
    },
    cardAtPoint(clientX, clientY) {
      const cards = [...(this.$el?.querySelectorAll?.('[data-card-id]') || [])];
      const containing = cards.filter((card) =>
        this.pointInRect(clientX, clientY, card.getBoundingClientRect())
      );
      if (containing.length) {
        return containing[containing.length - 1];
      }
      const sectionEl = this.sectionAtPoint(clientX, clientY);
      const pool = sectionEl
        ? cards.filter((card) => sectionEl.contains(card))
        : cards;
      if (!pool.length) {
        return null;
      }
      let best = pool[0];
      let bestDist = Infinity;
      pool.forEach((card) => {
        const dist = this.distanceToRect(
          clientX,
          clientY,
          card.getBoundingClientRect()
        );
        if (dist < bestDist) {
          bestDist = dist;
          best = card;
        }
      });
      return best;
    },
    sectionAtPoint(clientX, clientY) {
      const items = [
        ...(this.$el?.querySelectorAll?.('[data-page-block-id]') || []),
      ];
      const hits = items.filter((item) => {
        if (item.getAttribute('data-section-id') == null) {
          return false;
        }
        return this.pointInRect(
          clientX,
          clientY,
          item.getBoundingClientRect()
        );
      });
      return hits[hits.length - 1] || null;
    },
    pointInRect(clientX, clientY, rect) {
      return Boolean(
        rect &&
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
      );
    },
    distanceToRect(clientX, clientY, rect) {
      if (!rect) {
        return Infinity;
      }
      const dx =
        clientX < rect.left
          ? rect.left - clientX
          : clientX > rect.right
            ? clientX - rect.right
            : 0;
      const dy =
        clientY < rect.top
          ? rect.top - clientY
          : clientY > rect.bottom
            ? clientY - rect.bottom
            : 0;
      return dx * dx + dy * dy;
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
    pageItemAtPoint(clientX, clientY) {
      const items = [
        ...(this.$el?.querySelectorAll?.('[data-page-block-id]') || []),
      ];
      return (
        items.find((item) => {
          const rect = item.getBoundingClientRect();
          return (
            clientX >= rect.left &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom
          );
        }) || null
      );
    },
    previousPageSiblingId(blockId) {
      const blocks = this.layout.blocks || [];
      const index = blocks.findIndex((block) => block.id === blockId);
      if (index <= 0) {
        return null;
      }
      return blocks[index - 1].id;
    },
    pageEdgeDropSlots() {
      const items = this.measuredShells(
        '[data-page-block-id]',
        'data-page-block-id'
      );
      const slots = [];
      items.forEach((shell, index) => {
        const midX = (shell.left + shell.right) / 2;
        const midY = (shell.top + shell.bottom) / 2;
        const prevId = index === 0 ? null : items[index - 1].id;
        slots.push({
          afterId: prevId,
          x: midX,
          y: shell.top,
          side: 'before',
          neighborId: shell.id,
        });
        slots.push({
          afterId: shell.id,
          x: midX,
          y: shell.bottom,
          side: 'after',
          neighborId: shell.id,
        });
        slots.push({
          afterId: shell.id,
          x: shell.left,
          y: midY,
          side: 'left',
          neighborId: shell.id,
        });
        slots.push({
          afterId: shell.id,
          x: shell.right,
          y: midY,
          side: 'right',
          neighborId: shell.id,
        });
      });
      return slots;
    },
    previousSiblingIn(parent, blockId) {
      const children = parent?.children || [];
      const index = children.findIndex((child) => child.id === blockId);
      if (index <= 0) {
        return null;
      }
      return children[index - 1].id;
    },
    cardDropBesideInSection(section, sectionEl, clientX, clientY) {
      const cards = [
        ...(sectionEl?.querySelectorAll?.('[data-card-id]') || []),
      ];
      const overlapping = cards.filter((card) => {
        const rect = card.getBoundingClientRect();
        return clientY >= rect.top && clientY <= rect.bottom;
      });
      const targetEl =
        overlapping.sort((left, right) => {
          const leftMid =
            left.getBoundingClientRect().left +
            left.getBoundingClientRect().width / 2;
          const rightMid =
            right.getBoundingClientRect().left +
            right.getBoundingClientRect().width / 2;
          return (
            Math.abs(clientX - leftMid) - Math.abs(clientX - rightMid)
          );
        })[0] || null;
      if (!targetEl) {
        return null;
      }
      const cardId = targetEl.getAttribute('data-card-id');
      const rect = targetEl.getBoundingClientRect();
      const side = this.cardDropSide(rect, clientX, clientY, targetEl);
      return {
        afterId:
          side === 'left' || side === 'before'
            ? this.previousSiblingIn(section, cardId)
            : cardId,
        parentId: section.id,
        neighborId: cardId,
        side,
      };
    },
    isCheckoutFooterHit(clientX, clientY, cardEl) {
      if (
        !cardEl ||
        typeof document === 'undefined' ||
        typeof document.elementFromPoint !== 'function'
      ) {
        return false;
      }
      const hit = document.elementFromPoint(clientX, clientY);
      if (!hit || !cardEl.contains?.(hit)) {
        return false;
      }
      return Boolean(
        hit.closest?.('.help-footer, .block-shell--checkout, .canvas-row--pin-end')
      );
    },
    cardDropSide(rect, clientX, clientY, cardEl) {
      if (this.isCheckoutFooterHit(clientX, clientY, cardEl)) {
        return 'after';
      }
      const height = rect?.height || 0;
      const width = rect?.width || 0;
      if (!height) {
        return clientX < (rect?.left || 0) + width / 2 ? 'left' : 'right';
      }
      const distTop = clientY - rect.top;
      const distBottom = rect.bottom - clientY;
      const distLeft = clientX - rect.left;
      const distRight = rect.right - clientX;
      const minV = Math.min(distTop, distBottom);
      const minH = Math.min(distLeft, distRight);
      const sideStrip = Math.max(24, Math.min(width * 0.18, 72));
      const vertStrip = Math.max(24, Math.min(height * 0.18, 72));
      const inSide = minH < sideStrip;
      const inVert = minV < vertStrip;
      if (inSide && !inVert) {
        return distLeft < distRight ? 'left' : 'right';
      }
      return distTop < distBottom ? 'before' : 'after';
    },
    sectionDropSide(rect, clientX, clientY) {
      const bandY = Math.max(40, Math.min(rect.height * 0.16, 64));
      const centerPad = Math.max(rect.width * 0.15, 48);
      const inTop = clientY < rect.top + bandY;
      const inBottom = clientY > rect.bottom - bandY;
      const inHorizontalCenter =
        clientX >= rect.left + centerPad && clientX <= rect.right - centerPad;
      if (inTop && inHorizontalCenter) {
        return 'before';
      }
      if (inBottom && inHorizontalCenter) {
        return 'after';
      }
      const midX = rect.left + rect.width / 2;
      return clientX < midX ? 'left' : 'right';
    },
    resolvePageLayoutDrop(clientX, clientY, typeHint) {
      const ghost = typeHint || this.ghostType;
      const itemEl = this.pageItemAtPoint(clientX, clientY);
      if (ghost === CUSTOM_SECTION && itemEl) {
        const id = itemEl.getAttribute('data-page-block-id');
        const item = findBlock(this.layout, id);
        if (item?.type === CUSTOM_SECTION) {
          const rect = itemEl.getBoundingClientRect();
          const side = this.sectionDropSide(rect, clientX, clientY);
          if (side === 'before' || side === 'after') {
            return this.sectionRowTarget(id, side);
          }
          return this.sectionHorizontalSide(id, side, rect, clientY);
        }
      }
      const cardEl = this.cardAtPoint(clientX, clientY);
      if (cardEl) {
        const cardId = cardEl.getAttribute('data-card-id');
        const pageId = findPageContainerId(this.layout, cardId);
        const pageItem = findBlock(this.layout, pageId);
        if (ghost === CUSTOM_SECTION && pageItem?.type === CUSTOM_SECTION) {
          const sectionEl =
            (this.$el &&
              Array.from(
                this.$el.querySelectorAll('[data-page-block-id]')
              ).find(
                (el) => el.getAttribute('data-page-block-id') === pageId
              )) ||
            this.pageItemAtPoint(clientX, clientY);
          const rect = (sectionEl || cardEl).getBoundingClientRect();
          const side = this.sectionDropSide(rect, clientX, clientY);
          if (side === 'before' || side === 'after') {
            return this.sectionRowTarget(pageId, side);
          }
          return this.sectionHorizontalSide(pageId, side, rect, clientY);
        }
        const cardRect = cardEl.getBoundingClientRect();
        if (ghost === CUSTOM_CARD && pageItem?.type === CUSTOM_SECTION) {
          const side = this.cardDropSide(
            cardRect,
            clientX,
            clientY,
            cardEl
          );
          return {
            afterId:
              side === 'left' || side === 'before'
                ? this.previousSiblingIn(pageItem, cardId)
                : cardId,
            parentId: pageId,
            neighborId: cardId,
            side,
          };
        }
      }
      if (itemEl) {
        const id = itemEl.getAttribute('data-page-block-id');
        const item = findBlock(this.layout, id);
        const rect = itemEl.getBoundingClientRect();
        const edgeX = Math.max(24, Math.min(rect.width * 0.28, 96));
        const edgeY = Math.max(20, Math.min(rect.height * 0.22, 72));
        if (ghost === CUSTOM_SECTION) {
          if (clientX < rect.left + edgeX) {
            return this.sectionHorizontalSide(id, 'left', rect, clientY);
          }
          if (clientX > rect.right - edgeX) {
            return this.sectionHorizontalSide(id, 'right', rect, clientY);
          }
          if (clientY < rect.top + edgeY) {
            return this.sectionRowTarget(id, 'before');
          }
          if (clientY > rect.bottom - edgeY) {
            return this.sectionRowTarget(id, 'after');
          }
          return this.sectionRowTarget(id, 'after');
        }
        if (ghost === CUSTOM_CARD && item?.type === CUSTOM_SECTION) {
          const target = this.cardDropBesideInSection(
            item,
            itemEl,
            clientX,
            clientY
          );
          if (target) {
            return target;
          }
          return {
            afterId: this.trailingId(item.children),
            parentId: id,
            neighborId: this.trailingId(item.children),
            side: 'after',
          };
        }
      }
      const nearest = nearestDropSlot(this.pageEdgeDropSlots(), clientX, clientY);
      if (nearest && ghost === CUSTOM_SECTION) {
        if (nearest.side === 'left' || nearest.side === 'right') {
          return this.sectionHorizontalSide(
            nearest.neighborId,
            nearest.side,
            null,
            clientY
          );
        }
        if (nearest.side === 'before' || nearest.side === 'after') {
          return nearest;
        }
      }
      if (ghost === CUSTOM_CARD) {
        const sectionId =
          nearest?.neighborId &&
          findBlock(this.layout, nearest.neighborId)?.type === CUSTOM_SECTION
            ? nearest.neighborId
            : this.trailingPageId;
        const section = findBlock(this.layout, sectionId);
        if (section?.type === CUSTOM_SECTION) {
          return {
            afterId: this.trailingId(section.children),
            parentId: section.id,
            neighborId: this.trailingId(section.children),
            side: 'after',
          };
        }
      }
      const trailingId = this.trailingPageId;
      return {
        afterId: trailingId,
        side: 'after',
        neighborId: trailingId || undefined,
      };
    },
    dropTypeFromEvent(event) {
      return (
        this.ghostType ||
        event?.dataTransfer?.getData?.('application/x-bb-block-type') ||
        event?.dataTransfer?.getData?.('text/plain') ||
        null
      );
    },
    resolveDropTarget(clientX, clientY, typeHint) {
      const ghost = typeHint || this.ghostType;
      const checkoutId = findCheckoutCard(this.layout)?.id || CHECKOUT_CARD_ID;

      if (ghost === CUSTOM_SECTION || ghost === CUSTOM_CARD) {
        return this.resolvePageLayoutDrop(clientX, clientY, ghost);
      }

      const cardEl = this.cardAtPoint(clientX, clientY);
      const cardId = cardEl?.getAttribute('data-card-id');
      if (!cardId) {
        return {
          afterId: null,
          parentId: checkoutId,
        };
      }
      const card = cardEl;
      const cardRect = card?.getBoundingClientRect?.();
      const children =
        findBlock(this.layout, cardId)?.children || this.checkoutCardChildren;
      if (cardRect?.height) {
        if (clientY < cardRect.top) {
          this.setPinBandLatch(cardId, false);
          return { afterId: null, parentId: cardId };
        }
        if (clientY > cardRect.bottom) {
          this.setPinBandLatch(cardId, true);
          return {
            afterId: lastUnpinnedId(children, this.draggingBlockId),
            parentId: cardId,
            pinToBottom: this.canPinContentType(ghost),
          };
        }
      }
      const slots = this.cardDropSlots(cardId);
      const cell =
        canDropInColumn(this.ghostType) &&
        this.columnCellAtPoint(clientX, clientY);
      if (cell) {
        slots.push(...this.columnSlotsForCell(cell));
      }
      const target =
        nearestDropSlot(slots, clientX, clientY) || {
          afterId: this.trailingId(children),
          parentId: cardId,
        };
      if (
        this.canPinContentType(ghost) &&
        this.shouldPinContentToCardBottom(
          ghost,
          cardRect,
          clientY,
          cardId,
          target,
          slots
        )
      ) {
        return {
          afterId: target?.pinToBottom
            ? target.afterId
            : lastUnpinnedId(children, this.draggingBlockId),
          parentId: cardId,
          pinToBottom: true,
        };
      }
      return {
        afterId: target?.afterId ?? null,
        parentId: cardId,
      };
    },
    canPinContentType(ghost) {
      return Boolean(
        ghost &&
          ghost !== CUSTOM_CARD &&
          ghost !== CUSTOM_SECTION &&
          ghost !== CUSTOM_COLUMNS &&
          ghost !== 'system.checkoutPackage' &&
          isContentBlockType(ghost)
      );
    },
    setPinBandLatch(cardId, pinned) {
      this.pinBandCardId = cardId || null;
      this.pinBandLatched = Boolean(pinned && cardId);
    },
    leftoverMagnetYs(slots) {
      const stackSlots = (slots || []).filter((slot) => !slot.pinToBottom);
      const lastStack = stackSlots[stackSlots.length - 1];
      const pinEntry = (slots || []).find((slot) => slot.pinToBottom);
      return {
        stackY: lastStack?.y,
        pinY: pinEntry?.y,
      };
    },
    shouldPinContentToCardBottom(ghost, cardRect, clientY, cardId, target, slots) {
      if (!cardRect?.height || !this.canPinContentType(ghost)) {
        this.setPinBandLatch(null, false);
        return false;
      }
      if (this.pinBandCardId !== cardId) {
        this.setPinBandLatch(cardId, false);
      }
      const { stackY, pinY } = this.leftoverMagnetYs(slots);
      if (Number.isFinite(stackY) && Number.isFinite(pinY)) {
        const distStack = Math.abs(clientY - stackY);
        const distPin = Math.abs(clientY - pinY);
        if (
          this.pinBandCardId === cardId &&
          Math.abs(distPin - distStack) < 16
        ) {
          return this.pinBandLatched;
        }
        const nearerPin = distPin <= distStack;
        this.setPinBandLatch(cardId, nearerPin);
        return nearerPin;
      }
      const wantPin = Boolean(target?.pinToBottom);
      this.setPinBandLatch(cardId, wantPin);
      return wantPin;
    },
    idBeforeCheckout(children) {
      const items = (children || []).filter(
        (item) => item.id !== this.draggingBlockId
      );
      const checkoutIndex = items.findIndex(
        (item) => item.type === 'system.checkoutPackage'
      );
      if (checkoutIndex === 0) {
        return null;
      }
      if (checkoutIndex > 0) {
        return items[checkoutIndex - 1].id;
      }
      return this.trailingId(items);
    },
    applyDropTarget(target) {
      if (target?.parentId != null && target?.columnIndex != null) {
        this.activePageDrop = null;
        this.activeAfterId = undefined;
        this.activeListDrop = null;
        this.activeColumnDrop = {
          parentId: target.parentId,
          columnIndex: target.columnIndex,
          afterId: target.afterId,
        };
        return;
      }
      if (
        target?.side === 'left' ||
        target?.side === 'right' ||
        target?.side === 'before' ||
        target?.side === 'after'
      ) {
        this.activeColumnDrop = null;
        this.activeListDrop = null;
        this.activeAfterId = undefined;
        this.activePageDrop = {
          neighborId: target.neighborId,
          side: target.side,
        };
        return;
      }
      this.activePageDrop = null;
      this.activeColumnDrop = null;
      this.activeListDrop = {
        parentId: target?.parentId ?? null,
        afterId: target ? target.afterId : null,
        pinToBottom: Boolean(target?.pinToBottom),
      };
      this.activeAfterId = target ? target.afterId : null;
    },
    emitResolvedDrop(event, target) {
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      this.activeListDrop = null;
      this.activePageDrop = null;
      const payload = {
        afterId: target?.afterId ?? null,
      };
      if (target?.parentId != null) {
        payload.parentId = target.parentId;
        if (target.columnIndex != null) {
          payload.columnIndex = target.columnIndex;
        }
      }
      if (target?.side) {
        payload.side = target.side;
      }
      if (target?.neighborId) {
        payload.neighborId = target.neighborId;
      }
      if (target?.pinToBottom) {
        payload.pinToBottom = true;
      }
      if (this.draggingBlockId) {
        payload.id = this.draggingBlockId;
        this.draggingBlockId = null;
        this.hideDragSource = false;
        this.$emit('move', payload);
        return;
      }
      payload.type =
        this.draggingType || this.armedType || event.dataTransfer?.getData('text/plain');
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
    setDropEffect(event) {
      if (!event?.dataTransfer) {
        return;
      }
      const allowed = String(event.dataTransfer.effectAllowed || '').toLowerCase();
      if (allowed === 'copy' || allowed === 'copylink' || allowed === 'link') {
        event.dataTransfer.dropEffect = 'copy';
        return;
      }
      event.dataTransfer.dropEffect = this.draggingBlockId ? 'move' : 'copy';
    },
    onSectionDragOver(event) {
      event.preventDefault();
      this.updateDropTargetFromPoint(event);
      this.setDropEffect(event);
    },
    updateDropTargetFromPoint(event) {
      if (!this.isDropArmed || typeof event?.clientY !== 'number') {
        return;
      }
      this.lastDropPoint = { x: event.clientX, y: event.clientY };
      const target = this.resolveDropTarget(event.clientX, event.clientY);
      this.applyDropTarget(target);
      this.setDropEffect(event);
    },
    onCanvasPointer(event) {
      this.updateDropTargetFromPoint(event);
    },
    onCanvasDropEvent(event) {
      this.droppedOnCanvas = true;
      const dropType = this.dropTypeFromEvent(event);
      if (typeof event?.clientY === 'number') {
        this.lastDropPoint = { x: event.clientX, y: event.clientY };
        this.emitResolvedDrop(
          event,
          this.resolveDropTarget(event.clientX, event.clientY, dropType)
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
    onDropZoneClick(afterId, parentId, event, pinHint) {
      if (!this.armedType || this.draggingType || this.draggingBlockId) {
        return;
      }
      if (this.armedType === CUSTOM_CARD || this.armedType === CUSTOM_SECTION) {
        if (typeof event?.clientX === 'number') {
          this.placeArmedAtPoint(event);
          return;
        }
        this.$emit('drop', {
          afterId: parentId || afterId,
          type: this.armedType,
          side: 'after',
          neighborId: parentId || afterId,
        });
        return;
      }
      this.activeAfterId = undefined;
      this.activeColumnDrop = null;
      this.activeListDrop = null;
      const payload = { afterId, type: this.armedType };
      if (parentId) {
        payload.parentId = parentId;
        if (pinHint === true) {
          payload.pinToBottom = true;
        }
      }
      this.$emit('drop', payload);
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
        this.activeListDrop = null;
        this.activePageDrop = null;
      }
      this.lastDropPoint = null;
      window.setTimeout(() => {
        this.justDragged = false;
      }, 0);
    },
    isOnForm(event) {
      return Boolean(
        event.target?.closest?.('.canvas-card') ||
          event.target?.closest?.('.canvas-section') ||
          event.target?.closest?.('.section-splitter')
      );
    },
    onBackgroundDragOver(event) {
      if (this.isOnForm(event)) {
        return;
      }
      if (!this.isDropArmed) {
        return;
      }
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
      if (this.armedType === CUSTOM_CARD || this.armedType === CUSTOM_SECTION) {
        this.placeArmedAtPoint(event);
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
      this.activeListDrop = null;
      this.activePageDrop = null;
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
  display: flex;
  flex-direction: column;
  flex: 0 0 auto;
  height: auto;
}
.canvas-header {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 3.5rem;
  padding: 0.625rem 0;
  box-shadow: 0 0 4px 0 rgba(97, 112, 128, 0.11);
  flex-shrink: 0;
}
.page-surface {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  max-width: 100%;
  min-width: 0;
  overflow: visible;
}
.page-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  flex: 0 0 auto;
  width: 100%;
  max-width: 100%;
  min-width: 0;
}
.page-item {
  position: relative;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.canvas-section {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: stretch;
  align-content: stretch;
  row-gap: 16px;
  column-gap: 0;
  height: auto;
  padding: 0;
  box-sizing: border-box;
}
.canvas-section.selected,
.canvas-card.selected {
  outline: 2px solid #1589c2;
  outline-offset: 2px;
}
.page-item.canvas-section.selected {
  z-index: 5;
}
.section-splitter {
  flex: 0 0 16px;
  width: 16px;
  margin: 0 -8px;
  cursor: col-resize;
  z-index: 3;
  align-self: stretch;
  background: transparent;
}
.section-resize-handle {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 12px;
  z-index: 6;
  border: 0;
  padding: 0;
  cursor: ns-resize;
  background: transparent;
}
.page-item-remove {
  top: 8px;
  right: 8px;
}
.canvas-card {
  position: relative;
  box-sizing: border-box;
  min-height: 4rem;
  max-width: 100%;
  min-width: 0;
  overflow: visible;
}
.canvas-card > .insert-gap,
.canvas-row {
  flex-shrink: 0;
  overflow: visible;
}
.canvas-card--stretch {
  display: flex;
  flex-direction: column;
}
.page-item.drop-left::before,
.page-item.drop-right::after,
.canvas-card.drop-left::before,
.canvas-card.drop-right::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 6px;
  background: rgba(21, 137, 194, 0.55);
  z-index: 6;
  pointer-events: none;
}
.page-item.drop-left::before,
.canvas-card.drop-left::before {
  left: 0;
}
.page-item.drop-right::after,
.canvas-card.drop-right::after {
  right: 0;
}
.page-item.drop-before::before,
.page-item.drop-after::after,
.canvas-card.drop-before::before,
.canvas-card.drop-after::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  height: 6px;
  background: rgba(21, 137, 194, 0.55);
  z-index: 6;
  pointer-events: none;
}
.page-item.drop-before::before {
  top: 0;
}
.page-item.drop-after::after {
  bottom: 0;
}
.canvas-card.drop-before::before {
  top: 0;
}
.canvas-card.drop-after::after {
  bottom: 0;
}
.card-resize-handle {
  position: absolute;
  padding: 0;
  border: 0;
  background: transparent;
  z-index: 5;
}
.card-resize-handle--width {
  top: 12px;
  width: 12px;
  height: calc(100% - 24px);
  cursor: ew-resize;
}
.card-resize-handle--right {
  right: 0;
}
.card-resize-handle--left {
  left: 0;
}
.card-resize-handle--height {
  left: 12px;
  right: 12px;
  width: auto;
  height: 12px;
  cursor: ns-resize;
}
.card-resize-handle--bottom {
  bottom: 0;
}
.card-resize-handle--top {
  top: 0;
}
.card-resize-handle--corner {
  width: 14px;
  height: 14px;
  z-index: 6;
}
.card-resize-handle--se {
  right: 0;
  bottom: 0;
  cursor: nwse-resize;
}
.card-resize-handle--sw {
  left: 0;
  bottom: 0;
  cursor: nesw-resize;
}
.card-resize-handle--ne {
  right: 0;
  top: 0;
  cursor: nesw-resize;
}
.card-resize-handle--nw {
  left: 0;
  top: 0;
  cursor: nwse-resize;
}
.block-shell {
  position: relative;
  overflow: visible;
  cursor: grab;
  border-radius: 4px;
  min-height: 1.5rem;
  padding: 0.15rem 0.25rem;
  text-align: center;
  user-select: none;
}
.block-shell.selected {
  z-index: 4;
}
.block-shell--checkout {
  padding: 0;
  border-radius: 0;
  flex: 0 0 auto;
  width: 100%;
}
.block-shell--field {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  box-sizing: border-box;
}
.block-shell--field.selected {
  box-shadow: inset 0 0 0 1px #c5d0da;
}
.block-shell--field > .editable-copy,
.block-shell--field > .locked-copy,
.block-shell--field > .name,
.block-shell--field > .description,
.block-shell--field > .pricing,
.block-shell--field > .remaining,
.block-shell--field > .custom-heading,
.block-shell--field > .custom-text,
.block-shell--field > .custom-image,
.block-shell--field > .image-placeholder {
  display: block;
  width: 100%;
  box-sizing: border-box;
  flex: 1 1 auto;
  vertical-align: top;
}
.block-shell--field > .custom-button,
.block-shell--field > .cta {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 100%;
  flex: 1 1 auto;
  align-self: stretch;
}
.block-shell.editing {
  user-select: text;
  cursor: text;
}
.block-remove {
  position: absolute;
  top: -15px;
  right: -15px;
  z-index: 10;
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
  pointer-events: auto;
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
  color: #fff;
  border: none;
  padding: 0.75rem 1rem;
  font-weight: 600;
  border-radius: 4px;
  text-align: center;
  box-sizing: border-box;
  white-space: nowrap;
}
.custom-button {
  width: 100%;
  min-width: 0;
  height: 100%;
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
.canvas-row--pin-end {
  width: 100%;
  flex: 0 0 auto;
}
.canvas-row--pin-end-start {
  margin-top: auto;
}
.canvas-pin-group {
  width: 100%;
  flex: 0 0 auto;
  margin-top: auto;
}
.checkout-package {
  width: 100%;
}
.help-footer {
  margin-top: 1rem;
  margin-left: calc(-1 * var(--card-pad-left, 20px));
  margin-right: calc(-1 * var(--card-pad-right, 20px));
  margin-bottom: calc(-1 * var(--card-pad-bottom, 0px));
  padding: 1rem;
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
  display: flex;
  flex-direction: column;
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
.page-gap {
  flex: 0 0 auto;
  min-height: 0.5rem;
}
.insert-gap.open {
  grid-template-rows: 1fr;
  margin: 0.35rem 0;
}
.insert-gap-inner {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}
[data-inline-editor] {
  outline: none;
  cursor: text;
  min-width: 1ch;
  box-sizing: border-box;
}
.block-shell--field [data-inline-editor] {
  flex: 1 1 auto;
  width: 100%;
  min-height: 100%;
  border: 0;
  padding: 0.15rem 0.35rem;
}
.custom-text[data-inline-editor] {
  white-space: pre-wrap;
}
</style>
