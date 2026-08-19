import {
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BUTTON,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
  CUSTOM_TEXT,
  KNOWN_BLOCK_TYPES,
  PAGE_LAYOUT_VERSION,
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
  CUSTOM_BLOCK_TYPES,
  CUSTOM_BUTTON,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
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

export function usesButtonPadding(type?: string): boolean {
  return type === CUSTOM_BUTTON || type === SYSTEM_CHECKOUT;
}

export function defaultSpacingForType(type: string): SpacingProps {
  const marginBottomByType: Record<string, number> = {
    [SYSTEM_TITLE]: 8,
    [CUSTOM_HEADING]: 8,
    [SYSTEM_DESCRIPTION]: 24,
    [CUSTOM_TEXT]: 24,
    [SYSTEM_PRICE]: 24,
    [SYSTEM_REMAINING]: 16,
    [SYSTEM_CHECKOUT]: 0,
    [CUSTOM_BUTTON]: 16,
    [CUSTOM_IMAGE]: 16,
    [CUSTOM_DIVIDER]: 16,
    [CUSTOM_COLUMNS]: 16,
  };
  const isButton = usesButtonPadding(type);
  return {
    marginTop: type === CUSTOM_DIVIDER ? 16 : 0,
    marginRight: 0,
    marginBottom: marginBottomByType[type] ?? 16,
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
  return block;
}

export function createDefaultLayout(): PageLayout {
  return {
    version: PAGE_LAYOUT_VERSION,
    blocks: [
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
    ],
  };
}

export function columnCountFromProps(
  props?: PageBlock['props']
): 2 | 3 {
  return Number(props?.count) === 3 ? 3 : 2;
}

export function canDropInColumn(type: string | null | undefined): boolean {
  return Boolean(type && KNOWN_TYPE_SET.has(type) && type !== CUSTOM_COLUMNS);
}

export type ColumnDropTarget = {
  parentId: string;
  columnIndex: number;
};

function cloneBlock(block: PageBlock): PageBlock {
  return {
    ...block,
    props: block.props ? { ...block.props } : undefined,
    columns: block.columns
      ? block.columns.map((column) => column.map(cloneBlock))
      : undefined,
  };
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

function parseBlock(item: PageBlock, allowColumns: boolean): PageBlock | null {
  if (!item?.id || !item.type || !isKnownType(item.type)) {
    return null;
  }
  if (item.type === CUSTOM_COLUMNS && !allowColumns) {
    return null;
  }
  const block: PageBlock = {
    id: String(item.id),
    type: item.type,
    locked: isLockedBlock(item),
    props: item.props && typeof item.props === 'object' ? item.props : {},
  };
  if (item.type === CUSTOM_COLUMNS) {
    return normalizeColumnsBlock({
      ...block,
      columns: parseColumnLists(item.columns),
    });
  }
  return block;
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

function extractBlock(
  layout: PageLayout,
  blockId: string
): { layout: PageLayout; block: PageBlock | null } {
  const next = cloneLayout(layout);
  const index = next.blocks.findIndex((block) => block.id === blockId);
  if (index >= 0) {
    const [block] = next.blocks.splice(index, 1);
    return { layout: next, block };
  }
  for (const parent of next.blocks) {
    if (!parent.columns) {
      continue;
    }
    for (let columnIndex = 0; columnIndex < parent.columns.length; columnIndex += 1) {
      const nestedIndex = parent.columns[columnIndex].findIndex(
        (block) => block.id === blockId
      );
      if (nestedIndex >= 0) {
        const [block] = parent.columns[columnIndex].splice(nestedIndex, 1);
        return { layout: next, block };
      }
    }
  }
  return { layout: next, block: null };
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

export function ensureCheckoutPackageLast(layout: PageLayout): PageLayout {
  const next = cloneLayout(layout);
  if (!hasBlockType(next.blocks, SYSTEM_CHECKOUT)) {
    next.blocks.push({
      id: 'sys-checkout',
      type: SYSTEM_CHECKOUT,
      locked: true,
      props: { align: 'center' },
    });
  }
  return next;
}

export function ensureRequiredSystemBlocks(layout: PageLayout): PageLayout {
  const next = ensureCheckoutPackageLast(layout);
  for (const system of createDefaultLayout().blocks) {
    if (hasBlockType(next.blocks, system.type)) {
      continue;
    }
    const checkoutIndex = next.blocks.findIndex(
      (block) => block.type === SYSTEM_CHECKOUT
    );
    const insertAt = checkoutIndex >= 0 ? checkoutIndex : next.blocks.length;
    next.blocks.splice(insertAt, 0, cloneBlock(system));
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
    const parsed = parseBlock(item as PageBlock, true);
    if (parsed) {
      blocks.push(parsed);
    }
  }
  if (blocks.length === 0) {
    return null;
  }
  return ensureCheckoutPackageLast({
    version: candidate.version || PAGE_LAYOUT_VERSION,
    blocks,
  });
}

export function stringifyPageLayout(layout: PageLayout): string {
  return JSON.stringify(ensureCheckoutPackageLast(layout));
}

export function insertBlockAfter(
  layout: PageLayout,
  afterId: string | null,
  block: PageBlock,
  columnTarget?: ColumnDropTarget | null
): PageLayout {
  if (columnTarget?.parentId) {
    if (!canDropInColumn(block.type)) {
      return cloneLayout(layout);
    }
    const next = cloneLayout(layout);
    const parentIndex = next.blocks.findIndex(
      (item) => item.id === columnTarget.parentId
    );
    if (parentIndex < 0 || next.blocks[parentIndex].type !== CUSTOM_COLUMNS) {
      return cloneLayout(layout);
    }
    const parent = normalizeColumnsBlock(next.blocks[parentIndex]);
    const columnIndex = Math.min(
      Math.max(0, Number(columnTarget.columnIndex) || 0),
      parent.columns!.length - 1
    );
    const column = parent.columns?.[columnIndex];
    if (!column) {
      return cloneLayout(layout);
    }
    let insertAt = 0;
    if (afterId != null) {
      const found = column.findIndex((item) => item.id === afterId);
      insertAt = found >= 0 ? found + 1 : column.length;
    }
    column.splice(insertAt, 0, cloneBlock(block));
    next.blocks[parentIndex] = parent;
    return next;
  }
  const next = cloneLayout(layout);
  const insertAt =
    afterId == null
      ? 0
      : next.blocks.findIndex((item) => item.id === afterId) + 1;
  const index = insertAt <= 0 ? 0 : insertAt;
  next.blocks.splice(index, 0, cloneBlock(block));
  return ensureCheckoutPackageLast(next);
}

export function moveBlockAfter(
  layout: PageLayout,
  blockId: string,
  afterId: string | null,
  columnTarget?: ColumnDropTarget | null
): PageLayout {
  if (afterId === blockId) {
    return cloneLayout(layout);
  }
  const current = findBlock(layout, blockId);
  if (!current) {
    return cloneLayout(layout);
  }
  if (columnTarget?.parentId) {
    const parent = findBlock(layout, columnTarget.parentId);
    if (
      !parent ||
      parent.type !== CUSTOM_COLUMNS ||
      !canDropInColumn(current.type)
    ) {
      return cloneLayout(layout);
    }
  }
  const extracted = extractBlock(layout, blockId);
  if (!extracted.block) {
    return cloneLayout(layout);
  }
  const next = insertBlockAfter(
    extracted.layout,
    afterId,
    extracted.block,
    columnTarget
  );
  if (!findBlock(next, blockId)) {
    return cloneLayout(layout);
  }
  return next;
}

function columnListsOf(block: PageBlock): PageBlock[][] {
  if (!Array.isArray(block.columns)) {
    return [];
  }
  return block.columns.map((column) => (Array.isArray(column) ? column : []));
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
      rescued.push(copy);
      return;
    }
    columnListsOf(item).forEach((column) => {
      column.forEach(visit);
    });
  };
  visit(block);
  return rescued;
}

export function removeBlock(layout: PageLayout, blockId: string): PageLayout {
  const current = findBlock(layout, blockId);
  if (!current || isLockedBlock(current)) {
    return ensureRequiredSystemBlocks(layout);
  }
  const rescued = collectLockedDescendants(current);
  const next = cloneLayout(layout);
  const index = next.blocks.findIndex((item) => item.id === blockId);
  if (index >= 0) {
    next.blocks.splice(index, 1, ...rescued);
    return ensureRequiredSystemBlocks(next);
  }
  const extracted = extractBlock(layout, blockId);
  if (rescued.length) {
    extracted.layout.blocks.push(...rescued);
  }
  return ensureRequiredSystemBlocks(extracted.layout);
}

export function updateBlockProps(
  layout: PageLayout,
  blockId: string,
  props: Record<string, string | number | boolean | null | undefined>
): PageLayout {
  const next = cloneLayout(layout);

  const apply = (block: PageBlock): PageBlock => {
    if (block.id !== blockId) {
      if (!block.columns) {
        return block;
      }
      return {
        ...block,
        columns: block.columns.map((column) => column.map(apply)),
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

/** Drop targets: before the first block and after every block. */
export function dropAfterIds(layout: PageLayout): Array<string | null> {
  const ids: Array<string | null> = [null];
  for (const block of layout.blocks) {
    ids.push(block.id);
  }
  return ids;
}

export type DropSlot = {
  afterId: string | null;
  x: number;
  y: number;
  parentId?: string;
  columnIndex?: number;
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
