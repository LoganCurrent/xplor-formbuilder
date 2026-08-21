import {
  CHECKOUT_CARD_ID,
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BUTTON,
  CUSTOM_CARD,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
  CUSTOM_SECTION,
  CUSTOM_TEXT,
  KNOWN_BLOCK_TYPES,
  PAGE_LAYOUT_VERSION,
  PAGE_SECTION_ID,
  SYSTEM_BLOCK_TYPES,
  SYSTEM_CHECKOUT,
  SYSTEM_DESCRIPTION,
  SYSTEM_PRICE,
  SYSTEM_REMAINING,
  SYSTEM_TITLE,
  type CustomBlockType,
  type PageBlock,
  type PageBlockType,
  type PageLayout,
} from '@/types/landingPageLayout';

export {
  CHECKOUT_CARD_ID,
  PAGE_SECTION_ID,
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BUTTON,
  CUSTOM_CARD,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
  CUSTOM_SECTION,
  CUSTOM_TEXT,
  KNOWN_BLOCK_TYPES,
  PAGE_LAYOUT_VERSION,
  SYSTEM_CHECKOUT,
  SYSTEM_DESCRIPTION,
  SYSTEM_PRICE,
  SYSTEM_REMAINING,
  SYSTEM_TITLE,
} from '@/types/landingPageLayout';
export { PAGE_LAYOUT_TEMPLATE_KEY } from '@/types/landingPageLayout';

const CUSTOM_TYPE_SET = new Set<string>(CUSTOM_BLOCK_TYPES);
const SYSTEM_TYPE_SET = new Set<string>(SYSTEM_BLOCK_TYPES);
const KNOWN_TYPE_SET = new Set<string>(KNOWN_BLOCK_TYPES);

export function isCustomBlockType(type: string): type is CustomBlockType {
  return CUSTOM_TYPE_SET.has(type);
}

export function isLockedBlock(block: PageBlock): boolean {
  return (
    Boolean(block.locked) ||
    SYSTEM_TYPE_SET.has(block.type) ||
    !isCustomBlockType(block.type)
  );
}

const ALLOWED_INLINE_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'DEL',
  'BR',
]);

export function plainTextFromHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(?:b|strong|i|em|u|s|strike|del)[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

export function isEmptyEditableText(value: unknown): boolean {
  return !plainTextFromHtml(value).trim();
}

export function shouldDeleteEmptyTextBlock(
  block: PageBlock | null | undefined
): boolean {
  if (!block || isLockedBlock(block)) {
    return false;
  }
  if (block.type !== CUSTOM_HEADING && block.type !== CUSTOM_TEXT) {
    return false;
  }
  return isEmptyEditableText(block.props?.text);
}

export function sanitizeInlineHtml(html: unknown): string {
  const raw = String(html ?? '');
  if (!raw) {
    return '';
  }
  if (typeof document === 'undefined' || !document.createElement) {
    return raw.replace(/<(?!\/?(?:b|strong|i|em|u|s|strike|del|br)\b)[^>]*>/gi, '');
  }
  const template = document.createElement('template');
  template.innerHTML = raw;
  const walk = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) {
        node.removeChild(child);
        return;
      }
      const el = child as HTMLElement;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
        node.removeChild(el);
        return;
      }
      if (!ALLOWED_INLINE_TAGS.has(el.tagName)) {
        while (el.firstChild) {
          node.insertBefore(el.firstChild, el);
        }
        node.removeChild(el);
        walk(node);
        return;
      }
      while (el.attributes.length) {
        el.removeAttribute(el.attributes[0].name);
      }
      walk(el);
    });
  };
  walk(template.content);
  return template.innerHTML;
}

export function createBlockId(): string {
  return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultPropsForType(
  type: CustomBlockType
): Record<string, string | number> {
  switch (type) {
    case CUSTOM_HEADING:
      return {
        text: 'Heading',
        fontSize: 24,
        color: '#00152A',
        fontFamily: 'Avenir',
        fontWeight: 600,
        align: 'center',
      };
    case CUSTOM_TEXT:
      return {
        text: 'Add your text here',
        fontSize: 16,
        color: '#00152A',
        fontFamily: 'Avenir',
        align: 'center',
      };
    case CUSTOM_IMAGE:
      return { src: '', alt: '', width: 100, align: 'center' };
    case CUSTOM_BUTTON:
      return {
        text: 'Click here',
        href: '',
        backgroundColor: '#00152A',
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'Avenir',
        fontWeight: 600,
        align: 'center',
      };
    case CUSTOM_DIVIDER:
      return { color: '#D9E7F0', thickness: 1, align: 'center' };
    case CUSTOM_COLUMNS:
      return {
        count: 2,
        gap: 16,
        dividerColor: '#D9E7F0',
        dividerThickness: 1,
        align: 'center',
      };
    case CUSTOM_CARD:
      return {
        backgroundColor: '#ffffff',
        paddingTop: 20,
        paddingRight: 20,
        paddingBottom: 0,
        paddingLeft: 20,
        width: DEFAULT_CARD_WIDTH,
        minHeight: DEFAULT_CARD_HEIGHT,
        borderRadius: 0,
        align: 'center',
        verticalAlign: 'middle',
        contentAlign: 'top',
      };
    case CUSTOM_SECTION:
      return {
        width: 100,
        minHeight: DEFAULT_SECTION_HEIGHT,
        backgroundColor: '#d6ebec',
        backgroundImage: '',
        backgroundPosition: 'center center',
      };
    default:
      return {};
  }
}

export type SpacingProps = {
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
};

const MARGIN_KEYS: Array<keyof SpacingProps> = [
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
];

const PADDING_KEYS: Array<keyof SpacingProps> = [
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
];

const BUTTON_PADDING = {
  paddingTop: 12,
  paddingRight: 20,
  paddingBottom: 12,
  paddingLeft: 20,
};

export const DEFAULT_CARD_WIDTH = 60;
export const DEFAULT_CARD_HEIGHT = 50;

export function usesButtonPadding(type?: string): boolean {
  return type === CUSTOM_BUTTON || type === SYSTEM_CHECKOUT;
}

export function usesContentWidth(type?: string | null): boolean {
  return (
    type === CUSTOM_HEADING ||
    type === CUSTOM_TEXT ||
    type === CUSTOM_IMAGE ||
    type === CUSTOM_BUTTON ||
    type === SYSTEM_TITLE ||
    type === SYSTEM_DESCRIPTION ||
    type === SYSTEM_PRICE ||
    type === SYSTEM_REMAINING
  );
}

export function defaultSpacingForType(type: string): SpacingProps {
  const isButton = usesButtonPadding(type);
  return {
    marginTop: type === CUSTOM_DIVIDER ? 16 : 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    paddingTop: isButton ? BUTTON_PADDING.paddingTop : 0,
    paddingRight: isButton ? BUTTON_PADDING.paddingRight : 0,
    paddingBottom: isButton ? BUTTON_PADDING.paddingBottom : 0,
    paddingLeft: isButton ? BUTTON_PADDING.paddingLeft : 0,
  };
}

function numericProp(
  props: PageBlock['props'],
  key: keyof SpacingProps,
  fallback: number
): number {
  const value = props?.[key];
  if (value == null || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function styleFromKeys(
  block: PageBlock | { type?: string; props?: PageBlock['props'] } | null,
  keys: Array<keyof SpacingProps>
): Record<string, string> {
  const defaults = defaultSpacingForType(block?.type || '');
  const props = block?.props;
  const style: Record<string, string> = {};
  for (const key of keys) {
    style[key] = `${numericProp(props, key, defaults[key])}px`;
  }
  return style;
}

export function spacingStyleFromBlock(
  block: PageBlock | { type?: string; props?: PageBlock['props'] } | null
): Record<string, string> {
  return styleFromKeys(block, MARGIN_KEYS);
}

export function paddingStyleFromBlock(
  block: PageBlock | { type?: string; props?: PageBlock['props'] } | null
): Record<string, string> {
  return styleFromKeys(block, PADDING_KEYS);
}

export function isCardType(type: string | null | undefined): boolean {
  return type === CUSTOM_CARD;
}

export function isSectionType(type: string | null | undefined): boolean {
  return type === CUSTOM_SECTION;
}

export function isCheckoutCard(
  block: PageBlock | null | undefined
): boolean {
  return Boolean(
    block && block.type === CUSTOM_CARD && block.id === CHECKOUT_CARD_ID
  );
}

export function isSystemContentType(type: string | null | undefined): boolean {
  return Boolean(type && SYSTEM_TYPE_SET.has(type));
}

const SYSTEM_FIELD_LABELS: Record<string, string> = {
  [SYSTEM_TITLE]: 'title',
  [SYSTEM_DESCRIPTION]: 'description',
  [SYSTEM_PRICE]: 'price',
  [SYSTEM_REMAINING]: 'remaining spots field',
  [SYSTEM_CHECKOUT]: 'checkout button',
};

export function firstSystemField(
  block: PageBlock | null | undefined
): PageBlock | null {
  return systemFieldsIn(block)[0] || null;
}

export function systemFieldsIn(
  block: PageBlock | null | undefined
): PageBlock[] {
  const found: PageBlock[] = [];
  const visit = (item: PageBlock | null | undefined) => {
    if (!item) {
      return;
    }
    if (isSystemContentType(item.type)) {
      found.push(item);
      return;
    }
    childrenOf(item).forEach(visit);
    columnListsOf(item).forEach((column) => {
      column.forEach(visit);
    });
  };
  visit(block);
  return found;
}

function requiredFieldList(fields: PageBlock[]): string {
  const labels = [
    ...new Set(
      fields.map((field) => SYSTEM_FIELD_LABELS[field.type] || 'this field')
    ),
  ];
  return labels.join(', ');
}

export function deletionBlockedMessage(
  block: PageBlock | null | undefined
): string | null {
  if (!block || isSystemContentType(block.type)) {
    return null;
  }
  if (block.type !== CUSTOM_CARD && block.type !== CUSTOM_SECTION) {
    return null;
  }
  const fields = systemFieldsIn(block);
  if (!fields.length) {
    return null;
  }
  const container =
    block.type === CUSTOM_SECTION
      ? 'section'
      : block.type === CUSTOM_CARD
        ? 'card'
        : 'block';
  return `You cannot delete this ${container} as it contains one or more required fields (${requiredFieldList(fields)}).`;
}

export function contentWidthPercent(
  block: PageBlock | null | undefined,
  fallback = 100
): number {
  const value = Number(block?.props?.width);
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return Math.min(100, Math.max(1, value));
}

export function checkoutCtaSizeStyle(
  block: PageBlock | null | undefined
): Record<string, string> {
  return contentSizeStyle(block);
}

export function contentSizeStyle(
  block: PageBlock | null | undefined
): Record<string, string> {
  const align = String(block?.props?.align || 'center');
  const style: Record<string, string> = {
    width: `${contentWidthPercent(block)}%`,
    maxWidth: '100%',
    display: 'block',
    boxSizing: 'border-box',
  };
  if (align === 'left') {
    style.marginLeft = '0';
    style.marginRight = 'auto';
  } else if (align === 'right') {
    style.marginLeft = 'auto';
    style.marginRight = '0';
  } else {
    style.marginLeft = 'auto';
    style.marginRight = 'auto';
  }
  const minHeight = Number(block?.props?.minHeight);
  if (Number.isFinite(minHeight) && minHeight > 0) {
    style.minHeight = `${Math.round(minHeight)}px`;
  }
  return style;
}

export function isContentBlockType(type: string | null | undefined): boolean {
  return Boolean(
    type &&
      KNOWN_TYPE_SET.has(type) &&
      type !== CUSTOM_CARD &&
      type !== CUSTOM_SECTION
  );
}

export function createCustomBlock(type: CustomBlockType): PageBlock {
  const block: PageBlock = {
    id: createBlockId(),
    type,
    locked: false,
    props: defaultPropsForType(type),
  };
  if (type === CUSTOM_COLUMNS) {
    block.columns = [[], []];
  }
  if (type === CUSTOM_CARD || type === CUSTOM_SECTION) {
    block.children = [];
  }
  return block;
}

function createDefaultSystemBlocks(): PageBlock[] {
  return [
    {
      id: 'sys-title',
      type: SYSTEM_TITLE,
      locked: true,
      props: { align: 'center' },
    },
    {
      id: 'sys-description',
      type: SYSTEM_DESCRIPTION,
      locked: true,
      props: { align: 'center' },
    },
    {
      id: 'sys-price',
      type: SYSTEM_PRICE,
      locked: true,
      props: { align: 'center' },
    },
    {
      id: 'sys-remaining',
      type: SYSTEM_REMAINING,
      locked: true,
      props: { align: 'center' },
    },
    {
      id: 'sys-checkout',
      type: SYSTEM_CHECKOUT,
      locked: true,
      props: { align: 'center' },
    },
  ];
}

function createCheckoutCard(children: PageBlock[]): PageBlock {
  return {
    id: CHECKOUT_CARD_ID,
    type: CUSTOM_CARD,
    locked: true,
    props: defaultPropsForType(CUSTOM_CARD),
    children,
  };
}

export function sectionContainsCheckout(
  block: PageBlock | null | undefined
): boolean {
  return Boolean(
    block &&
      block.type === CUSTOM_SECTION &&
      childrenOf(block).some(isCheckoutCard)
  );
}

function createPageSection(children: PageBlock[]): PageBlock {
  return {
    id: PAGE_SECTION_ID,
    type: CUSTOM_SECTION,
    locked: children.some(isCheckoutCard),
    props: { ...defaultPropsForType(CUSTOM_SECTION), width: 100 },
    children,
  };
}

function wrapTopLevelCheckoutInSection(blocks: PageBlock[]): PageBlock[] {
  if (findCheckoutCardIn(blocks) && !blocks.some(isCheckoutCard)) {
    return blocks;
  }
  const index = blocks.findIndex(isCheckoutCard);
  if (index < 0) {
    return blocks;
  }
  const next = blocks.slice();
  const checkout = next[index];
  next[index] = createPageSection([checkout]);
  return next;
}

export function createDefaultLayout(): PageLayout {
  return {
    version: PAGE_LAYOUT_VERSION,
    blocks: [
      createPageSection([createCheckoutCard(createDefaultSystemBlocks())]),
    ],
  };
}

export function columnCountFromProps(
  props?: PageBlock['props']
): 2 | 3 {
  return Number(props?.count) === 3 ? 3 : 2;
}

export function canDropInColumn(type: string | null | undefined): boolean {
  return Boolean(
    type &&
      KNOWN_TYPE_SET.has(type) &&
      type !== CUSTOM_COLUMNS &&
      type !== CUSTOM_CARD &&
      type !== CUSTOM_SECTION
  );
}

export type ColumnDropTarget = {
  parentId: string;
  columnIndex?: number;
  pinToBottom?: boolean;
};

export type LayoutDropTarget = {
  parentId?: string;
  columnIndex?: number;
  pinToBottom?: boolean;
};

function cloneBlock(block: PageBlock): PageBlock {
  return {
    ...block,
    props: block.props ? { ...block.props } : undefined,
    columns: block.columns
      ? block.columns.map((column) => column.map(cloneBlock))
      : undefined,
    children: block.children ? block.children.map(cloneBlock) : undefined,
  };
}

function cloneLayout(layout: PageLayout): PageLayout {
  return {
    version: layout.version || PAGE_LAYOUT_VERSION,
    blocks: layout.blocks.map(cloneBlock),
  };
}

function isKnownType(type: string): type is PageBlockType {
  return KNOWN_TYPE_SET.has(type);
}

function childrenOf(block: PageBlock | null | undefined): PageBlock[] {
  return Array.isArray(block?.children) ? block.children : [];
}

function columnListsOf(block: PageBlock): PageBlock[][] {
  if (!Array.isArray(block.columns)) {
    return [];
  }
  return block.columns.map((column) => (Array.isArray(column) ? column : []));
}

function normalizeColumnsBlock(block: PageBlock): PageBlock {
  if (block.type !== CUSTOM_COLUMNS) {
    return cloneBlock(block);
  }
  const count = columnCountFromProps(block.props);
  const next = cloneBlock(block);
  const columns = next.columns ? next.columns.map((column) => [...column]) : [];
  while (columns.length < count) {
    columns.push([]);
  }
  if (columns.length > count) {
    const extra = columns.splice(count);
    extra.forEach((column) => {
      columns[count - 1] = columns[count - 1].concat(column);
    });
  }
  next.columns = columns;
  next.props = {
    ...(next.props || {}),
    count,
  };
  return next;
}

function mergeDefaultProps(type: PageBlockType, props: PageBlock['props']) {
  if (type !== CUSTOM_CARD && type !== CUSTOM_SECTION) {
    return props && typeof props === 'object' ? { ...props } : {};
  }
  return {
    ...defaultPropsForType(type),
    ...(props && typeof props === 'object' ? props : {}),
  };
}

function parseBlock(item: PageBlock, allowColumns: boolean): PageBlock | null {
  if (!item?.id || !item.type || !isKnownType(item.type)) {
    return null;
  }
  if (item.type === CUSTOM_COLUMNS && !allowColumns) {
    return null;
  }
  if (
    (item.type === CUSTOM_CARD || item.type === CUSTOM_SECTION) &&
    !allowColumns
  ) {
    return null;
  }
  const locked =
    item.id === CHECKOUT_CARD_ID ? true : isLockedBlock(item);
  const block: PageBlock = {
    id: String(item.id),
    type: item.type,
    locked,
    props: mergeDefaultProps(item.type, item.props),
  };
  if (item.type === CUSTOM_COLUMNS) {
    return normalizeColumnsBlock({
      ...block,
      columns: parseColumnLists(item.columns),
    });
  }
  if (item.type === CUSTOM_CARD) {
    block.children = parseCardChildren(item.children);
    return block;
  }
  if (item.type === CUSTOM_SECTION) {
    block.children = parseSectionChildren(item.children);
    if (sectionContainsCheckout(block)) {
      block.locked = true;
    }
    return block;
  }
  return block;
}

function parseCardChildren(raw: unknown): PageBlock[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const blocks: PageBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const parsed = parseBlock(item as PageBlock, true);
    if (
      parsed &&
      isContentBlockType(parsed.type) &&
      parsed.type !== CUSTOM_CARD &&
      parsed.type !== CUSTOM_SECTION
    ) {
      blocks.push(parsed);
    }
  }
  return blocks;
}

function parseSectionChildren(raw: unknown): PageBlock[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const blocks: PageBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const parsed = parseBlock(item as PageBlock, true);
    if (parsed && parsed.type === CUSTOM_CARD) {
      blocks.push(parsed);
    }
  }
  return blocks;
}

function parseColumnLists(raw: unknown): PageBlock[][] {
  if (!Array.isArray(raw)) {
    return [[], []];
  }
  return raw.map((column) => {
    if (!Array.isArray(column)) {
      return [];
    }
    const blocks: PageBlock[] = [];
    for (const item of column) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      const parsed = parseBlock(item as PageBlock, false);
      if (parsed && canDropInColumn(parsed.type)) {
        blocks.push(parsed);
      }
    }
    return blocks;
  });
}

function hasBlockType(blocks: PageBlock[], type: PageBlockType): boolean {
  for (const block of blocks) {
    if (block.type === type) {
      return true;
    }
    if (block.children && hasBlockType(block.children, type)) {
      return true;
    }
    if (block.columns) {
      for (const column of block.columns) {
        if (hasBlockType(column, type)) {
          return true;
        }
      }
    }
  }
  return false;
}

function findInBlocks(blocks: PageBlock[], blockId: string): PageBlock | null {
  for (const block of blocks) {
    if (block.id === blockId) {
      return block;
    }
    if (block.children) {
      const nested = findInBlocks(block.children, blockId);
      if (nested) {
        return nested;
      }
    }
    if (block.columns) {
      for (const column of block.columns) {
        const nested = findInBlocks(column, blockId);
        if (nested) {
          return nested;
        }
      }
    }
  }
  return null;
}

type ListKind = 'page' | 'children' | 'column';

type ListRef = {
  list: PageBlock[];
  parent: PageBlock | null;
  kind: ListKind;
  columnIndex?: number;
};

function findListContainingIn(
  blocks: PageBlock[],
  blockId: string,
  parent: PageBlock | null
): ListRef | null {
  if (blocks.some((block) => block.id === blockId)) {
    let kind: ListKind = 'page';
    if (parent?.type === CUSTOM_COLUMNS) {
      kind = 'column';
    } else if (parent) {
      kind = 'children';
    }
    return { list: blocks, parent, kind };
  }
  for (const block of blocks) {
    if (block.children) {
      const found = findListContainingIn(block.children, blockId, block);
      if (found) {
        return found;
      }
    }
    if (block.columns) {
      for (let columnIndex = 0; columnIndex < block.columns.length; columnIndex += 1) {
        const found = findListContainingIn(
          block.columns[columnIndex],
          blockId,
          block
        );
        if (found) {
          found.kind = 'column';
          found.columnIndex = columnIndex;
          return found;
        }
      }
    }
  }
  return null;
}

function findListContaining(
  layout: PageLayout,
  blockId: string
): ListRef | null {
  return findListContainingIn(layout.blocks, blockId, null);
}

function extractFromList(
  blocks: PageBlock[],
  blockId: string
): PageBlock | null {
  const index = blocks.findIndex((block) => block.id === blockId);
  if (index < 0) {
    return null;
  }
  const [block] = blocks.splice(index, 1);
  return block;
}

function extractBlock(
  layout: PageLayout,
  blockId: string
): { layout: PageLayout; block: PageBlock | null } {
  const next = cloneLayout(layout);
  const fromPage = extractFromList(next.blocks, blockId);
  if (fromPage) {
    return { layout: next, block: fromPage };
  }
  const visit = (blocks: PageBlock[]): PageBlock | null => {
    for (const parent of blocks) {
      if (parent.children) {
        const nested = extractFromList(parent.children, blockId);
        if (nested) {
          return nested;
        }
        const deeper = visit(parent.children);
        if (deeper) {
          return deeper;
        }
      }
      if (parent.columns) {
        for (const column of parent.columns) {
          const nested = extractFromList(column, blockId);
          if (nested) {
            return nested;
          }
        }
      }
    }
    return null;
  };
  return { layout: next, block: visit(next.blocks) };
}

function findCheckoutCardIn(blocks: PageBlock[]): PageBlock | null {
  for (const block of blocks) {
    if (isCheckoutCard(block)) {
      return block;
    }
    if (block.type === CUSTOM_SECTION && block.children) {
      const nested = findCheckoutCardIn(block.children);
      if (nested) {
        return nested;
      }
    }
  }
  return null;
}

export function findCheckoutCard(layout: PageLayout): PageBlock | null {
  return findCheckoutCardIn(layout.blocks);
}

export function checkoutChildren(layout: PageLayout): PageBlock[] {
  return childrenOf(findCheckoutCard(layout));
}

export function isInsideCheckoutCard(
  layout: PageLayout,
  blockId: string | null | undefined
): boolean {
  const card = findCheckoutCard(layout);
  if (!card || !blockId) {
    return false;
  }
  if (card.id === blockId) {
    return true;
  }
  return Boolean(findInBlocks([card], blockId));
}

export const MIN_SECTION_WIDTH = 20;
export const MIN_CARD_WIDTH = 20;
export const CARD_PAIR_WIDTH = 47;
export const CARD_GUTTER_PERCENT = 2;
export const PAIRED_CARD_SHARE_PERCENT = 100 - CARD_GUTTER_PERCENT * 3;
export const MIN_CARD_HEIGHT = 64;
export const DEFAULT_SECTION_HEIGHT = 400;
export const MIN_SECTION_HEIGHT = 120;

export function clampSectionWidthPercent(
  raw: unknown,
  paired: boolean
): number {
  const max = paired ? 100 - MIN_SECTION_WIDTH : 100;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return MIN_SECTION_WIDTH;
  }
  return Math.min(max, Math.max(MIN_SECTION_WIDTH, parsed));
}

export function clampCardWidthPercent(raw: unknown): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return MIN_CARD_WIDTH;
  }
  return Math.min(100, Math.max(MIN_CARD_WIDTH, parsed));
}

export function sectionWidth(block: PageBlock | null | undefined): number {
  const value = Number(block?.props?.width);
  if (!Number.isFinite(value) || value <= 0) {
    return 100;
  }
  return Math.min(100, Math.max(MIN_SECTION_WIDTH, value));
}

export function sectionMinHeight(block: PageBlock | null | undefined): number {
  const value = Number(block?.props?.minHeight);
  if (!Number.isFinite(value) || value <= 0) {
    return DEFAULT_SECTION_HEIGHT;
  }
  return Math.max(MIN_SECTION_HEIGHT, value);
}

export function isSectionRowFull(
  layout: PageLayout,
  sectionId: string | null | undefined
): boolean {
  if (!sectionId) {
    return false;
  }
  const row = findPageRowForBlock(layout.blocks, sectionId);
  return Boolean(row && row.length >= 2);
}

export function pageLayoutRows(blocks: PageBlock[]): PageBlock[][] {
  const rows: PageBlock[][] = [];
  let index = 0;
  while (index < blocks.length) {
    const block = blocks[index];
    if (block.type !== CUSTOM_SECTION) {
      rows.push([block]);
      index += 1;
      continue;
    }
    const items: PageBlock[] = [];
    let width = 0;
    while (index < blocks.length && blocks[index].type === CUSTOM_SECTION) {
      const nextWidth = sectionWidth(blocks[index]);
      if (items.length && width + nextWidth > 100.01) {
        break;
      }
      items.push(blocks[index]);
      width += nextWidth;
      index += 1;
      if (width >= 99.99 || items.length >= 2) {
        break;
      }
    }
    rows.push(items);
  }
  return rows;
}

export function findPageRowForBlock(
  blocks: PageBlock[],
  blockId: string
): PageBlock[] | null {
  const rows = pageLayoutRows(blocks);
  return rows.find((row) => row.some((item) => item.id === blockId)) || null;
}

function resolvePageSectionNeighbor(
  layout: PageLayout,
  neighborId: string
): PageBlock | null {
  const direct = findBlock(layout, neighborId);
  if (direct?.type === CUSTOM_SECTION) {
    return direct;
  }
  const pageId = findPageContainerId(layout, neighborId);
  const pageItem = pageId ? findBlock(layout, pageId) : null;
  return pageItem?.type === CUSTOM_SECTION ? pageItem : null;
}

/** Insert a full-width section as a new row above/below the neighbor's row. */
export function insertPageSectionInNewRow(
  layout: PageLayout,
  neighborId: string,
  side: 'before' | 'after',
  incoming: PageBlock
): PageLayout {
  const next = cloneLayout(layout);
  const neighbor = resolvePageSectionNeighbor(next, neighborId);
  const section = asPageSection(incoming, 100);
  if (!neighbor) {
    insertAtInList(next.blocks, null, section);
    return ensureCheckoutPackageLast(next);
  }
  const row = findPageRowForBlock(next.blocks, neighbor.id);
  const edge = row
    ? side === 'before'
      ? row[0]
      : row[row.length - 1]
    : neighbor;
  const edgeIndex = next.blocks.findIndex((block) => block.id === edge.id);
  const insertAt =
    edgeIndex < 0
      ? next.blocks.length
      : side === 'before'
        ? edgeIndex
        : edgeIndex + 1;
  next.blocks.splice(insertAt, 0, section);
  return ensureCheckoutPackageLast(next);
}

export function movePageSectionInNewRow(
  layout: PageLayout,
  blockId: string,
  neighborId: string,
  side: 'before' | 'after'
): PageLayout {
  if (!blockId || blockId === neighborId) {
    return cloneLayout(layout);
  }
  const current = findBlock(layout, blockId);
  if (!current || current.type !== CUSTOM_SECTION) {
    return cloneLayout(layout);
  }
  const extracted = extractPageSection(layout, blockId);
  if (!extracted.block) {
    return cloneLayout(layout);
  }
  return insertPageSectionInNewRow(
    extracted.layout,
    neighborId,
    side,
    extracted.block
  );
}

function expandOrphanedSectionPair(
  layout: PageLayout,
  removedId: string,
  siblingId: string | null
): PageLayout {
  if (!siblingId) {
    return layout;
  }
  const sibling = findBlock(layout, siblingId);
  if (!sibling || sibling.type !== CUSTOM_SECTION) {
    return layout;
  }
  sibling.props = { ...(sibling.props || {}), width: 100 };
  return layout;
}

/** Remove a page section and expand its pair mate to 100% when the row had two. */
function extractPageSection(
  layout: PageLayout,
  blockId: string
): { layout: PageLayout; block: PageBlock | null } {
  const current = findBlock(layout, blockId);
  if (!current || current.type !== CUSTOM_SECTION) {
    return extractBlock(layout, blockId);
  }
  const row = findPageRowForBlock(layout.blocks, blockId);
  const siblingId =
    row && row.length === 2
      ? row.find((item) => item.id !== blockId)?.id || null
      : null;
  const extracted = extractBlock(layout, blockId);
  expandOrphanedSectionPair(extracted.layout, blockId, siblingId);
  return extracted;
}

export function sectionBackgroundStyle(
  block: PageBlock | null | undefined
): Record<string, string> {
  const style: Record<string, string> = {};
  const color = block?.props?.backgroundColor;
  if (color) {
    style.backgroundColor = String(color);
  }
  const image = block?.props?.backgroundImage;
  if (image) {
    style.backgroundImage = `url(${image})`;
    style.backgroundSize = 'cover';
    style.backgroundRepeat = 'no-repeat';
    style.backgroundPosition = String(
      block?.props?.backgroundPosition || 'center center'
    );
  }
  return style;
}

export function cardWidthPercent(block: PageBlock | null | undefined): number {
  const value = Number(block?.props?.width);
  if (!Number.isFinite(value) || value <= 0) {
    return 100;
  }
  return Math.min(100, Math.max(MIN_CARD_WIDTH, value));
}

export function cardAlign(
  block: PageBlock | null | undefined
): 'left' | 'center' | 'right' {
  const align = String(block?.props?.align || 'center');
  if (align === 'left' || align === 'right') {
    return align;
  }
  return 'center';
}

export function cardVerticalAlign(
  block: PageBlock | null | undefined
): 'top' | 'middle' | 'bottom' | 'stretch' {
  const align = String(block?.props?.verticalAlign || 'top');
  if (align === 'middle' || align === 'bottom' || align === 'stretch') {
    return align;
  }
  return 'top';
}

export function cardContentAlign(
  block: PageBlock | null | undefined
): 'top' | 'center' | 'bottom' {
  const align = String(block?.props?.contentAlign || 'top');
  if (align === 'center' || align === 'bottom') {
    return align;
  }
  return 'top';
}

export function isPinnedToBottom(block: PageBlock | null | undefined): boolean {
  if (!block) {
    return false;
  }
  if (block.type === SYSTEM_CHECKOUT) {
    return true;
  }
  return Boolean(block.props?.pinToBottom);
}

export function isPinGroupStart(
  children: PageBlock[] | null | undefined,
  blockId: string
): boolean {
  const first = (children || []).find((child) => isPinnedToBottom(child));
  return Boolean(first && first.id === blockId);
}

export function lastUnpinnedId(
  children: PageBlock[] | null | undefined,
  movingId?: string
): string | null {
  const items = (children || []).filter((item) => item.id !== movingId);
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (!isPinnedToBottom(items[index])) {
      return items[index].id;
    }
  }
  return null;
}

export function cardMinHeight(block: PageBlock | null | undefined): number {
  const value = Number(block?.props?.minHeight);
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return value;
}

export function cardMinHeightCss(
  block: PageBlock | null | undefined
): string | null {
  const value = cardMinHeight(block);
  if (value <= 0) {
    return null;
  }
  if (value > 100) {
    return `${Math.round(value)}px`;
  }
  return `${Math.round(value)}%`;
}

export function sectionCardRows(
  cards: PageBlock[] | null | undefined
): PageBlock[][] {
  const list = cards || [];
  const rows: PageBlock[][] = [];
  let index = 0;
  while (index < list.length) {
    const items: PageBlock[] = [];
    let width = 0;
    while (index < list.length) {
      const nextWidth = cardWidthPercent(list[index]);
      if (items.length && width + nextWidth > 100.01) {
        break;
      }
      items.push(list[index]);
      width += nextWidth;
      index += 1;
      if (width >= 99.99 || items.length >= 2) {
        break;
      }
    }
    rows.push(items);
  }
  return rows;
}

export function isCardPairedInSection(
  cards: PageBlock[] | null | undefined,
  cardId: string
): boolean {
  const row = sectionCardRows(cards).find((items) =>
    items.some((item) => item.id === cardId)
  );
  return Boolean(row && row.length > 1);
}

export function isCardLastInRow(
  cards: PageBlock[] | null | undefined,
  cardId: string
): boolean {
  const row = sectionCardRows(cards).find((items) =>
    items.some((item) => item.id === cardId)
  );
  return Boolean(row && row.length > 1 && row[row.length - 1].id === cardId);
}

export function cardRowAlign(
  cards: PageBlock[] | null | undefined,
  cardId: string
): 'left' | 'center' | 'right' {
  const row = sectionCardRows(cards).find((items) =>
    items.some((item) => item.id === cardId)
  );
  return cardAlign(row?.[0]);
}

function findPairedCardIds(
  layout: PageLayout,
  cardId: string
): [string, string] | null {
  const sectionId = findPageContainerId(layout, cardId);
  const section = findBlock(layout, sectionId);
  if (section?.type !== CUSTOM_SECTION) {
    return null;
  }
  const row = sectionCardRows(section.children).find((items) =>
    items.some((item) => item.id === cardId)
  );
  if (!row || row.length !== 2) {
    return null;
  }
  return [row[0].id, row[1].id];
}

function clampPairedCardWidth(raw: unknown): number {
  const max = PAIRED_CARD_SHARE_PERCENT - MIN_CARD_WIDTH;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return MIN_CARD_WIDTH;
  }
  return Math.min(max, Math.max(MIN_CARD_WIDTH, Math.round(parsed)));
}

function syncPairedCardRow(
  layout: PageLayout,
  cardId: string,
  pairIds: [string, string],
  props: Record<string, string | number | boolean | null | undefined>
): void {
  const current = findBlock(layout, cardId);
  const otherId = pairIds[0] === cardId ? pairIds[1] : pairIds[0];
  const other = findBlock(layout, otherId);
  if (!current || !other) {
    return;
  }
  if (props.width != null) {
    const width = clampPairedCardWidth(current.props?.width);
    current.props = { ...(current.props || {}), width };
    other.props = {
      ...(other.props || {}),
      width: PAIRED_CARD_SHARE_PERCENT - width,
    };
  }
  if (props.align != null) {
    other.props = { ...(other.props || {}), align: current.props?.align };
  }
}

function insertCardIntoSection(
  section: PageBlock,
  block: PageBlock,
  neighborId: string | null,
  side: 'left' | 'right' | 'before' | 'after' = 'after'
): void {
  if (!section.children) {
    section.children = [];
  }
  const children = section.children;
  const placeBefore = side === 'left' || side === 'before';
  const stack = side === 'before' || side === 'after';
  const neighbor = neighborId
    ? children.find((child) => child.id === neighborId) || null
    : null;
  if (!neighbor) {
    insertAtInList(
      children,
      placeBefore ? null : children[children.length - 1]?.id || null,
      block
    );
    return;
  }
  const row =
    sectionCardRows(children).find((items) =>
      items.some((item) => item.id === neighbor.id)
    ) || [neighbor];
  let afterId: string | null = neighbor.id;
  if (stack || row.length >= 2) {
    if (stack) {
      block.props = { ...(block.props || {}), width: 100 };
      if (row.length === 1) {
        neighbor.props = { ...(neighbor.props || {}), width: 100 };
      }
    } else {
      block.props = { ...(block.props || {}), width: 100 };
    }
    if (placeBefore) {
      const firstIndex = children.findIndex((child) => child.id === row[0].id);
      afterId = firstIndex > 0 ? children[firstIndex - 1].id : null;
    } else {
      afterId = row[row.length - 1].id;
    }
  } else {
    const gutterSpace = CARD_GUTTER_PERCENT * 3;
    if (cardWidthPercent(neighbor) + cardWidthPercent(block) > 100.01 - gutterSpace) {
      neighbor.props = { ...(neighbor.props || {}), width: CARD_PAIR_WIDTH };
      block.props = { ...(block.props || {}), width: CARD_PAIR_WIDTH };
    }
    if (placeBefore) {
      const index = children.findIndex((child) => child.id === neighbor.id);
      afterId = index > 0 ? children[index - 1].id : null;
    } else {
      afterId = neighbor.id;
    }
  }
  insertAtInList(children, afterId, block);
}

export function cardChromeStyle(
  block: PageBlock | null | undefined,
  options?: {
    inSection?: boolean;
    paired?: boolean;
    lastInRow?: boolean;
    rowAlign?: 'left' | 'center' | 'right';
  }
): Record<string, string> {
  const props = block?.props || {};
  const defaults = defaultPropsForType(CUSTOM_CARD);
  const numberOr = (key: string, fallback: number) => {
    const value = Number(props[key]);
    return Number.isFinite(value) ? value : fallback;
  };
  const align = cardAlign(block);
  const verticalAlign = cardVerticalAlign(block);
  const contentAlign = cardContentAlign(block);
  const paired = Boolean(options?.paired);
  const percent = cardWidthPercent(block);
  const size = `${percent}%`;
  const style: Record<string, string> = {
    backgroundColor: String(props.backgroundColor || defaults.backgroundColor),
    paddingTop: `${numberOr('paddingTop', Number(defaults.paddingTop))}px`,
    paddingRight: `${numberOr('paddingRight', Number(defaults.paddingRight))}px`,
    paddingBottom: `${numberOr('paddingBottom', Number(defaults.paddingBottom))}px`,
    paddingLeft: `${numberOr('paddingLeft', Number(defaults.paddingLeft))}px`,
    '--card-pad-top': `${numberOr('paddingTop', Number(defaults.paddingTop))}px`,
    '--card-pad-right': `${numberOr('paddingRight', Number(defaults.paddingRight))}px`,
    '--card-pad-bottom': `${numberOr('paddingBottom', Number(defaults.paddingBottom))}px`,
    '--card-pad-left': `${numberOr('paddingLeft', Number(defaults.paddingLeft))}px`,
    width: size,
    maxWidth: '100%',
    flex: paired ? `0 1 ${size}` : `0 0 ${size}`,
    borderRadius: `${numberOr('borderRadius', Number(defaults.borderRadius) || 0)}px`,
    '--card-radius': `${numberOr('borderRadius', Number(defaults.borderRadius) || 0)}px`,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent:
      contentAlign === 'center'
        ? 'center'
        : contentAlign === 'bottom'
          ? 'flex-end'
          : 'flex-start',
    alignSelf:
      verticalAlign === 'stretch'
        ? 'stretch'
        : verticalAlign === 'middle'
          ? 'center'
          : verticalAlign === 'bottom'
            ? 'flex-end'
            : 'flex-start',
  };
  if (paired) {
    const rowAlign = options?.rowAlign || 'center';
    const gutter = CARD_GUTTER_PERCENT;
    if (options?.lastInRow) {
      style.marginLeft = `${gutter}%`;
      style.marginRight =
        rowAlign === 'left'
          ? `${gutter * 2}%`
          : rowAlign === 'right'
            ? '0'
            : `${gutter}%`;
    } else {
      style.marginLeft =
        rowAlign === 'left'
          ? '0'
          : rowAlign === 'right'
            ? `${gutter * 2}%`
            : `${gutter}%`;
      style.marginRight = '0';
    }
  } else if (align === 'left') {
    style.marginLeft = '0';
    style.marginRight = 'auto';
  } else if (align === 'right') {
    style.marginLeft = 'auto';
    style.marginRight = '0';
  } else {
    style.marginLeft = 'auto';
    style.marginRight = 'auto';
  }
  const minHeight = cardMinHeightCss(block);
  if (minHeight) {
    style.minHeight = minHeight;
  }
  return style;
}

function ensureCheckoutCardExists(layout: PageLayout): PageLayout {
  const next = cloneLayout(layout);
  if (findCheckoutCard(next)) {
    return next;
  }
  const loose: PageBlock[] = [];
  const pageItems: PageBlock[] = [];
  for (const block of next.blocks) {
    if (block.type === CUSTOM_SECTION || block.type === CUSTOM_CARD) {
      pageItems.push(block);
    } else {
      loose.push(block);
    }
  }
  if (
    !loose.length &&
    pageItems.some((item) => Boolean(firstSystemField(item)))
  ) {
    return next;
  }
  const card = createCheckoutCard(
    loose.length ? loose : createDefaultSystemBlocks()
  );
  next.blocks = wrapTopLevelCheckoutInSection([card, ...pageItems]);
  return next;
}

function wrapLegacyPageBlocks(blocks: PageBlock[]): PageBlock[] {
  const hasContainer = blocks.some(
    (block) => block.type === CUSTOM_CARD || block.type === CUSTOM_SECTION
  );
  if (!hasContainer) {
    return wrapTopLevelCheckoutInSection([createCheckoutCard(blocks)]);
  }
  if (findCheckoutCardIn(blocks)) {
    const loose: PageBlock[] = [];
    const pageItems: PageBlock[] = [];
    let checkout: PageBlock | null = null;
    for (const block of blocks) {
      if (isCheckoutCard(block)) {
        checkout = block;
      } else if (block.type === CUSTOM_SECTION || block.type === CUSTOM_CARD) {
        pageItems.push(block);
      } else {
        loose.push(block);
      }
    }
    if (checkout && loose.length) {
      checkout.children = [...childrenOf(checkout), ...loose];
    }
    if (checkout) {
      return wrapTopLevelCheckoutInSection([
        checkout,
        ...pageItems.filter((item) => item !== checkout),
      ]);
    }
    return pageItems;
  }
  const loose: PageBlock[] = [];
  const pageItems: PageBlock[] = [];
  for (const block of blocks) {
    if (block.type === CUSTOM_SECTION || block.type === CUSTOM_CARD) {
      pageItems.push(block);
    } else {
      loose.push(block);
    }
  }
  return wrapTopLevelCheckoutInSection([
    createCheckoutCard(loose),
    ...pageItems,
  ]);
}

function insertIntoCheckoutChildren(
  layout: PageLayout,
  block: PageBlock,
  insertAt: number
): PageLayout {
  const next = ensureCheckoutCardExists(layout);
  const card = findCheckoutCard(next);
  if (!card) {
    return next;
  }
  if (!card.children) {
    card.children = [];
  }
  const index = Math.max(0, Math.min(insertAt, card.children.length));
  card.children.splice(index, 0, cloneBlock(block));
  return next;
}

function pinCheckoutInList(list: PageBlock[] | undefined): void {
  if (!Array.isArray(list)) {
    return;
  }
  const index = list.findIndex((child) => child.type === SYSTEM_CHECKOUT);
  if (index >= 0 && index < list.length - 1) {
    const [checkout] = list.splice(index, 1);
    list.push(checkout);
  }
}

function pinCheckoutPackageInCards(layout: PageLayout): void {
  const visit = (block: PageBlock) => {
    pinCheckoutInList(block.children);
    childrenOf(block).forEach(visit);
    columnListsOf(block).forEach((column) => {
      pinCheckoutInList(column);
      column.forEach(visit);
    });
  };
  layout.blocks.forEach(visit);
}

export function ensureCheckoutPackageLast(layout: PageLayout): PageLayout {
  const next = ensureCheckoutCardExists(layout);
  if (!hasBlockType(next.blocks, SYSTEM_CHECKOUT)) {
    const card = findCheckoutCard(next);
    if (!card) {
      return next;
    }
    if (!card.children) {
      card.children = [];
    }
    card.children.push({
      id: 'sys-checkout',
      type: SYSTEM_CHECKOUT,
      locked: true,
      props: { align: 'center' },
    });
  }
  pinCheckoutPackageInCards(next);
  return next;
}

export function ensureRequiredSystemBlocks(layout: PageLayout): PageLayout {
  const next = ensureCheckoutPackageLast(layout);
  const card = findCheckoutCard(next);
  if (!card) {
    return next;
  }
  if (!card.children) {
    card.children = [];
  }
  for (const system of createDefaultSystemBlocks()) {
    if (hasBlockType(next.blocks, system.type)) {
      continue;
    }
    const checkoutIndex = card.children.findIndex(
      (block) => block.type === SYSTEM_CHECKOUT
    );
    const insertAt = checkoutIndex >= 0 ? checkoutIndex : card.children.length;
    card.children.splice(insertAt, 0, cloneBlock(system));
  }
  return next;
}

export function parsePageLayout(raw: unknown): PageLayout | null {
  if (raw == null || raw === '') {
    return null;
  }
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return null;
  }
  const candidate = parsed as { version?: number; blocks?: unknown };
  if (!Array.isArray(candidate.blocks) || candidate.blocks.length === 0) {
    return null;
  }
  const blocks: PageBlock[] = [];
  for (const item of candidate.blocks) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const parsedBlock = parseBlock(item as PageBlock, true);
    if (parsedBlock) {
      blocks.push(parsedBlock);
    }
  }
  if (blocks.length === 0) {
    return null;
  }
  return ensureCheckoutPackageLast({
    version: candidate.version || PAGE_LAYOUT_VERSION,
    blocks: wrapLegacyPageBlocks(blocks),
  });
}

export function stringifyPageLayout(layout: PageLayout): string {
  return JSON.stringify(ensureCheckoutPackageLast(layout));
}

function isColumnDropTarget(
  layout: PageLayout,
  target?: LayoutDropTarget | null
): boolean {
  if (!target?.parentId || target.columnIndex == null) {
    return false;
  }
  const parent = findBlock(layout, target.parentId);
  return Boolean(parent && parent.type === CUSTOM_COLUMNS);
}

function isContainerDropTarget(
  layout: PageLayout,
  target?: LayoutDropTarget | null
): boolean {
  if (!target?.parentId || isColumnDropTarget(layout, target)) {
    return false;
  }
  const parent = findBlock(layout, target.parentId);
  return Boolean(
    parent && (parent.type === CUSTOM_CARD || parent.type === CUSTOM_SECTION)
  );
}

function destinationAllows(
  _layout: PageLayout,
  block: PageBlock,
  dest: { kind: ListKind; parent: PageBlock | null }
): boolean {
  if (block.type === CUSTOM_SECTION) {
    return dest.kind === 'page';
  }
  if (block.type === CUSTOM_CARD) {
    return dest.parent?.type === CUSTOM_SECTION;
  }
  if (dest.kind === 'page' || dest.parent?.type === CUSTOM_SECTION) {
    return false;
  }
  if (dest.kind === 'column') {
    if (!canDropInColumn(block.type) || !dest.parent) {
      return false;
    }
    return true;
  }
  if (dest.parent?.type !== CUSTOM_CARD) {
    return false;
  }
  return isContentBlockType(block.type);
}

function applyPinToBottom(block: PageBlock, pin: boolean): PageBlock {
  const next = cloneBlock(block);
  if (
    !isContentBlockType(next.type) ||
    next.type === SYSTEM_CHECKOUT ||
    next.type === CUSTOM_COLUMNS
  ) {
    return next;
  }
  next.props = { ...(next.props || {}) };
  if (pin) {
    next.props.pinToBottom = true;
  } else {
    delete next.props.pinToBottom;
  }
  return next;
}

function idBeforeCheckout(
  list: PageBlock[] | null | undefined,
  movingId?: string
): string | null {
  const items = (list || []).filter((item) => item.id !== movingId);
  const checkoutIndex = items.findIndex((item) => item.type === SYSTEM_CHECKOUT);
  if (checkoutIndex === 0) {
    return null;
  }
  if (checkoutIndex > 0) {
    return items[checkoutIndex - 1].id;
  }
  return items.length ? items[items.length - 1].id : null;
}

function isValidPinAfterId(
  list: PageBlock[],
  afterId: string | null,
  movingId?: string
): boolean {
  if (afterId == null) {
    return lastUnpinnedId(list, movingId) == null;
  }
  const items = list.filter((item) => item.id !== movingId);
  const after = items.find((item) => item.id === afterId);
  if (!after) {
    return false;
  }
  return (
    isPinnedToBottom(after) || after.id === lastUnpinnedId(list, movingId)
  );
}

function insertAtInList(
  list: PageBlock[],
  afterId: string | null,
  block: PageBlock,
  pinToBottom = false
): void {
  const incoming = applyPinToBottom(block, pinToBottom);
  const canPin =
    pinToBottom &&
    incoming.type !== CUSTOM_CARD &&
    incoming.type !== CUSTOM_SECTION;
  const after = canPin
    ? isValidPinAfterId(list, afterId, incoming.id)
      ? afterId
      : idBeforeCheckout(list, incoming.id)
    : afterId;
  let insertAt = 0;
  if (after != null) {
    const found = list.findIndex((item) => item.id === after);
    insertAt = found >= 0 ? found + 1 : list.length;
  }
  list.splice(insertAt, 0, incoming);
}

export function insertBlockAfter(
  layout: PageLayout,
  afterId: string | null,
  block: PageBlock,
  dropTarget?: LayoutDropTarget | null
): PageLayout {
  const next = cloneLayout(layout);

  if (isColumnDropTarget(next, dropTarget)) {
    if (!canDropInColumn(block.type)) {
      if (block.type === CUSTOM_CARD || block.type === CUSTOM_SECTION) {
        return block.type === CUSTOM_CARD
          ? insertCardOnBackground(next, dropTarget?.parentId || afterId, block)
          : insertOnPageAfter(next, dropTarget?.parentId || afterId, block);
      }
      return cloneLayout(layout);
    }
    const parent = findBlock(next, dropTarget!.parentId);
    if (!parent || parent.type !== CUSTOM_COLUMNS) {
      return cloneLayout(layout);
    }
    if (
      !destinationAllows(next, block, { kind: 'column', parent })
    ) {
      return cloneLayout(layout);
    }
    const normalized = normalizeColumnsBlock(parent);
    const columnIndex = Math.min(
      Math.max(0, Number(dropTarget!.columnIndex) || 0),
      normalized.columns!.length - 1
    );
    const column = normalized.columns?.[columnIndex];
    if (!column) {
      return cloneLayout(layout);
    }
    insertAtInList(column, afterId, block);
    const replace = (blocks: PageBlock[]): boolean => {
      const index = blocks.findIndex((item) => item.id === parent.id);
      if (index >= 0) {
        blocks[index] = normalized;
        return true;
      }
      return blocks.some(
        (item) => item.children && replace(item.children)
      );
    };
    replace(next.blocks);
    return ensureCheckoutPackageLast(next);
  }

  if (isContainerDropTarget(next, dropTarget)) {
    const parent = findBlock(next, dropTarget!.parentId);
    if (!parent) {
      return cloneLayout(layout);
    }
    const dest = { kind: 'children' as const, parent };
    if (!destinationAllows(next, block, dest)) {
      if (block.type === CUSTOM_CARD || block.type === CUSTOM_SECTION) {
        return block.type === CUSTOM_CARD
          ? insertCardOnBackground(next, parent.id, block)
          : insertOnPageAfter(next, parent.id, block);
      }
      if (isContentBlockType(block.type) && parent.type === CUSTOM_SECTION) {
        return cloneLayout(layout);
      }
      return cloneLayout(layout);
    }
    if (!parent.children) {
      parent.children = [];
    }
    if (parent.type === CUSTOM_SECTION && block.type === CUSTOM_CARD) {
      insertCardIntoSection(parent, block, afterId, 'after');
    } else {
      insertAtInList(parent.children, afterId, block, dropTarget?.pinToBottom);
    }
    return ensureCheckoutPackageLast(next);
  }

  if (afterId != null) {
    const location = findListContaining(next, afterId);
    if (location) {
      const dest = { kind: location.kind, parent: location.parent };
      if (!destinationAllows(next, block, dest)) {
        if (block.type === CUSTOM_CARD || block.type === CUSTOM_SECTION) {
          return block.type === CUSTOM_CARD
            ? insertCardOnBackground(next, afterId, block)
            : insertOnPageAfter(next, afterId, block);
        }
        if (isContentBlockType(block.type) && dest.kind === 'page') {
          const card = findCheckoutCard(next);
          return insertIntoCheckoutChildren(
            next,
            block,
            childrenOf(card).length
          );
        }
        return cloneLayout(layout);
      }
      if (block.type === CUSTOM_CARD && dest.parent?.type === CUSTOM_SECTION) {
        insertCardIntoSection(dest.parent, block, afterId, 'after');
      } else {
        insertAtInList(location.list, afterId, block, dropTarget?.pinToBottom);
      }
      return ensureCheckoutPackageLast(next);
    }
  }

  if (block.type === CUSTOM_SECTION) {
    insertAtInList(next.blocks, afterId, block);
    return ensureCheckoutPackageLast(next);
  }
  if (block.type === CUSTOM_CARD) {
    return insertCardOnBackground(next, afterId, block);
  }

  const card = findCheckoutCard(next);
  if (!card) {
    return insertIntoCheckoutChildren(next, block, 0);
  }
  if (!destinationAllows(next, block, { kind: 'children', parent: card })) {
    return cloneLayout(layout);
  }
  if (!card.children) {
    card.children = [];
  }
  insertAtInList(card.children, afterId, block, dropTarget?.pinToBottom);
  return ensureCheckoutPackageLast(next);
}

function wrapInSection(block: PageBlock, width: number): PageBlock {
  return {
    id: createBlockId(),
    type: CUSTOM_SECTION,
    locked: false,
    props: { ...defaultPropsForType(CUSTOM_SECTION), width },
    children: [cloneBlock(block)],
  };
}

function asPageSection(incoming: PageBlock, width: number): PageBlock {
  if (incoming.type === CUSTOM_SECTION) {
    const next = cloneBlock(incoming);
    next.props = { ...(next.props || {}), width };
    return next;
  }
  return wrapInSection(incoming, width);
}

export function insertBesidePageItem(
  layout: PageLayout,
  neighborId: string,
  side: 'left' | 'right' | 'before' | 'after',
  incoming: PageBlock
): PageLayout {
  if (incoming.type === CUSTOM_CARD) {
    const next = cloneLayout(layout);
    const pageId = findPageContainerId(next, neighborId);
    const parent = pageId ? findBlock(next, pageId) : null;
    if (parent?.type === CUSTOM_SECTION) {
      const neighborIsChild = Boolean(
        parent.children?.some((child) => child.id === neighborId)
      );
      const fallbackId =
        side === 'left' || side === 'before'
          ? parent.children?.[0]?.id || null
          : parent.children?.[parent.children.length - 1]?.id || null;
      insertCardIntoSection(
        parent,
        incoming,
        neighborIsChild ? neighborId : fallbackId,
        side
      );
      return ensureCheckoutPackageLast(next);
    }
    return insertCardOnBackground(next, neighborId, incoming);
  }
  if (incoming.type !== CUSTOM_SECTION) {
    return insertBlockAfter(layout, neighborId, incoming);
  }
  const next = cloneLayout(layout);
  let neighborIndex = next.blocks.findIndex((block) => block.id === neighborId);
  if (neighborIndex < 0) {
    const pageId = findPageContainerId(next, neighborId);
    neighborIndex = pageId
      ? next.blocks.findIndex((block) => block.id === pageId)
      : -1;
  }
  if (neighborIndex < 0) {
    insertAtInList(next.blocks, null, asPageSection(incoming, 100));
    return ensureCheckoutPackageLast(next);
  }
  const neighbor = next.blocks[neighborIndex];
  if (neighbor.type !== CUSTOM_SECTION && neighbor.type !== CUSTOM_CARD) {
    return insertBlockAfter(next, neighborId, incoming);
  }

  const rows = pageLayoutRows(next.blocks);
  const row = rows.find((items) => items.some((item) => item.id === neighbor.id));
  if (row && row.length > 1) {
    // Pair already full — refuse a third horizontal slot.
    return cloneLayout(layout);
  }

  if (neighbor.type === CUSTOM_CARD) {
    next.blocks[neighborIndex] = wrapInSection(neighbor, 50);
  } else {
    neighbor.props = { ...(neighbor.props || {}), width: 50 };
  }
  const insertAt = side === 'left' ? neighborIndex : neighborIndex + 1;
  next.blocks.splice(insertAt, 0, asPageSection(incoming, 50));
  return ensureCheckoutPackageLast(next);
}

export function moveBesidePageItem(
  layout: PageLayout,
  blockId: string,
  neighborId: string,
  side: 'left' | 'right' | 'before' | 'after'
): PageLayout {
  if (!blockId || blockId === neighborId) {
    return cloneLayout(layout);
  }
  const current = findBlock(layout, blockId);
  if (!current) {
    return cloneLayout(layout);
  }
  const extracted =
    current.type === CUSTOM_SECTION
      ? extractPageSection(layout, blockId)
      : extractBlock(layout, blockId);
  if (!extracted.block) {
    return cloneLayout(layout);
  }
  return insertBesidePageItem(
    extracted.layout,
    neighborId,
    side,
    extracted.block
  );
}

export function moveBlockAfter(
  layout: PageLayout,
  blockId: string,
  afterId: string | null,
  dropTarget?: LayoutDropTarget | null
): PageLayout {
  if (afterId === blockId && !dropTarget?.pinToBottom) {
    return cloneLayout(layout);
  }
  const current = findBlock(layout, blockId);
  if (!current) {
    return cloneLayout(layout);
  }
  if (isColumnDropTarget(layout, dropTarget)) {
    const parent = findBlock(layout, dropTarget!.parentId);
    if (
      !parent ||
      parent.type !== CUSTOM_COLUMNS ||
      !canDropInColumn(current.type) ||
      !destinationAllows(layout, current, { kind: 'column', parent })
    ) {
      return cloneLayout(layout);
    }
  } else if (isContainerDropTarget(layout, dropTarget)) {
    const parent = findBlock(layout, dropTarget!.parentId);
    if (
      !parent ||
      !destinationAllows(layout, current, { kind: 'children', parent })
    ) {
      return cloneLayout(layout);
    }
  } else if (afterId != null) {
    const location = findListContaining(layout, afterId);
    if (
      location &&
      !destinationAllows(layout, current, {
        kind: location.kind,
        parent: location.parent,
      })
    ) {
      return cloneLayout(layout);
    }
  } else if (
    isSystemContentType(current.type) ||
    isContentBlockType(current.type)
  ) {
    const card = findCheckoutCard(layout);
    if (
      !card ||
      !destinationAllows(layout, current, { kind: 'children', parent: card })
    ) {
      return cloneLayout(layout);
    }
  }

  const extracted =
    current.type === CUSTOM_SECTION
      ? extractPageSection(layout, blockId)
      : extractBlock(layout, blockId);
  if (!extracted.block) {
    return cloneLayout(layout);
  }
  const next = insertBlockAfter(
    extracted.layout,
    afterId,
    extracted.block,
    dropTarget
  );
  if (!findBlock(next, blockId)) {
    return cloneLayout(layout);
  }
  return next;
}

function collectLockedDescendants(block: PageBlock): PageBlock[] {
  const rescued: PageBlock[] = [];
  const visit = (item: PageBlock | null | undefined) => {
    if (!item || typeof item !== 'object') {
      return;
    }
    if (item !== block && isLockedBlock(item)) {
      const copy = cloneBlock(item);
      delete copy.columns;
      delete copy.children;
      rescued.push(copy);
      return;
    }
    childrenOf(item).forEach(visit);
    columnListsOf(item).forEach((column) => {
      column.forEach(visit);
    });
  };
  visit(block);
  return rescued;
}

function findFirstCard(layout: PageLayout): PageBlock | null {
  const visit = (item: PageBlock): PageBlock | null => {
    if (item.type === CUSTOM_CARD) {
      return item;
    }
    for (const child of childrenOf(item)) {
      const found = visit(child);
      if (found) {
        return found;
      }
    }
    return null;
  };
  for (const block of layout.blocks) {
    const found = visit(block);
    if (found) {
      return found;
    }
  }
  return null;
}

function insertRescuedIntoCheckout(
  layout: PageLayout,
  rescued: PageBlock[]
): PageLayout {
  if (!rescued.length) {
    return layout;
  }
  const next = cloneLayout(layout);
  const card = findCheckoutCard(next) || findFirstCard(next);
  if (!card) {
    return next;
  }
  if (!card.children) {
    card.children = [];
  }
  const checkoutIndex = card.children.findIndex(
    (block) => block.type === SYSTEM_CHECKOUT
  );
  const insertAt = checkoutIndex >= 0 ? checkoutIndex : card.children.length;
  card.children.splice(insertAt, 0, ...rescued);
  return next;
}

export function removeBlock(layout: PageLayout, blockId: string): PageLayout {
  const current = findBlock(layout, blockId);
  if (!current || isSystemContentType(current.type)) {
    return ensureRequiredSystemBlocks(layout);
  }
  if (deletionBlockedMessage(current)) {
    return ensureRequiredSystemBlocks(layout);
  }
  if (current.type === CUSTOM_SECTION) {
    const without = extractPageSection(layout, blockId);
    return ensureRequiredSystemBlocks(without.layout);
  }
  const rescued = collectLockedDescendants(current);
  const extracted = extractBlock(layout, blockId);
  return ensureRequiredSystemBlocks(
    insertRescuedIntoCheckout(extracted.layout, rescued)
  );
}

export function updateBlockProps(
  layout: PageLayout,
  blockId: string,
  props: Record<string, string | number | boolean | null | undefined>
): PageLayout {
  const next = cloneLayout(layout);
  const pairIds =
    props.width != null || props.align != null
      ? findPairedCardIds(next, blockId)
      : null;

  const apply = (block: PageBlock): PageBlock => {
    if (block.id !== blockId) {
      return {
        ...block,
        columns: block.columns
          ? block.columns.map((column) => column.map(apply))
          : undefined,
        children: block.children ? block.children.map(apply) : undefined,
      };
    }
    const updated: PageBlock = {
      ...block,
      props: {
        ...(block.props || {}),
        ...props,
      },
    };
    if (updated.type === CUSTOM_COLUMNS) {
      return normalizeColumnsBlock(updated);
    }
    return updated;
  };

  next.blocks = next.blocks.map(apply);
  if (pairIds) {
    syncPairedCardRow(next, blockId, pairIds, props);
  }
  return next;
}

export function setSectionWidth(
  layout: PageLayout,
  sectionId: string,
  widthPercent: number
): PageLayout {
  const next = cloneLayout(layout);
  const rows = pageLayoutRows(next.blocks);
  const row = rows.find((items) => items.some((item) => item.id === sectionId));
  const current = findBlock(next, sectionId);
  if (!current || current.type !== CUSTOM_SECTION) {
    return next;
  }
  const paired = Boolean(row && row.length === 2);
  const clamped = clampSectionWidthPercent(widthPercent, paired);
  if (paired) {
    const other = row.find((item) => item.id !== sectionId);
    if (other) {
      current.props = { ...(current.props || {}), width: clamped };
      other.props = { ...(other.props || {}), width: 100 - clamped };
      return next;
    }
  }
  current.props = { ...(current.props || {}), width: clamped };
  return next;
}

export function resizeAdjacentSectionWidths(
  layout: PageLayout,
  leftId: string,
  rightId: string,
  leftPercent: number
): PageLayout {
  const left = findBlock(layout, leftId);
  const right = findBlock(layout, rightId);
  if (
    !left ||
    !right ||
    left.type !== CUSTOM_SECTION ||
    right.type !== CUSTOM_SECTION
  ) {
    return cloneLayout(layout);
  }
  return setSectionWidth(layout, leftId, leftPercent);
}

/** Set section min-height; sync the value across a horizontal pair. */
export function resizeSectionHeight(
  layout: PageLayout,
  sectionId: string,
  heightPx: number
): PageLayout {
  const next = cloneLayout(layout);
  const current = findBlock(next, sectionId);
  if (!current || current.type !== CUSTOM_SECTION) {
    return next;
  }
  const clamped = Math.max(
    MIN_SECTION_HEIGHT,
    Math.round(Number(heightPx) || MIN_SECTION_HEIGHT)
  );
  const row = findPageRowForBlock(next.blocks, sectionId);
  const targets =
    row && row.length === 2
      ? row.filter((item) => item.type === CUSTOM_SECTION)
      : [current];
  targets.forEach((section) => {
    const block = findBlock(next, section.id);
    if (block) {
      block.props = { ...(block.props || {}), minHeight: clamped };
    }
  });
  return next;
}

export function findBlock(
  layout: PageLayout,
  blockId: string | null
): PageBlock | null {
  if (!blockId) {
    return null;
  }
  return findInBlocks(layout.blocks, blockId);
}

export function findPageContainerId(
  layout: PageLayout,
  blockId: string | null | undefined
): string | null {
  if (!blockId) {
    return null;
  }
  for (const item of layout.blocks) {
    if (item.id === blockId || findInBlocks([item], blockId)) {
      return item.id;
    }
  }
  return null;
}

function insertOnPageAfter(
  layout: PageLayout,
  hintId: string | null | undefined,
  block: PageBlock
): PageLayout {
  insertAtInList(layout.blocks, findPageContainerId(layout, hintId), block);
  return ensureCheckoutPackageLast(layout);
}

function insertCardOnBackground(
  layout: PageLayout,
  hintId: string | null | undefined,
  block: PageBlock
): PageLayout {
  const pageId = findPageContainerId(layout, hintId);
  const hinted = pageId ? findBlock(layout, pageId) : null;
  const section =
    hinted?.type === CUSTOM_SECTION
      ? hinted
      : layout.blocks.find((item) => item.type === CUSTOM_SECTION) || null;
  if (!section) {
    return layout;
  }
  if (!section.children) {
    section.children = [];
  }
  const nested = section.children.find((child) => child.id === hintId);
  const afterId =
    nested?.id ||
    findCheckoutCardIn(section.children)?.id ||
    section.children[section.children.length - 1]?.id ||
    null;
  insertCardIntoSection(section, block, afterId, 'after');
  return ensureCheckoutPackageLast(layout);
}

/** Drop targets: before the first block and after every block. */
export function dropAfterIds(layout: PageLayout): Array<string | null> {
  const ids: Array<string | null> = [null];
  for (const block of layout.blocks) {
    ids.push(block.id);
  }
  return ids;
}

export type PageDropSide = 'before' | 'after' | 'left' | 'right';

export type DropSlot = {
  afterId: string | null;
  x: number;
  y: number;
  parentId?: string;
  columnIndex?: number;
  side?: PageDropSide;
  neighborId?: string;
};

/** Pick the insertion slot closest to the pointer. */
export function nearestDropSlot<T extends { x: number; y: number }>(
  slots: T[],
  clientX: number,
  clientY: number
): T | null {
  if (!slots.length) {
    return null;
  }
  let best = slots[0];
  let bestDist = Infinity;
  for (const slot of slots) {
    const dx = clientX - slot.x;
    const dy = clientY - slot.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = slot;
    }
  }
  return best;
}
