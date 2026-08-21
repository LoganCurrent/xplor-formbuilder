export const PAGE_LAYOUT_TEMPLATE_KEY = 'key-page-layout';
export const PAGE_LAYOUT_VERSION = 2;
export const CHECKOUT_CARD_ID = 'sys-checkout-card';
export const PAGE_SECTION_ID = 'sys-page-section';

export const SYSTEM_TITLE = 'system.title';
export const SYSTEM_DESCRIPTION = 'system.description';
export const SYSTEM_PRICE = 'system.price';
export const SYSTEM_REMAINING = 'system.remaining';
export const SYSTEM_CHECKOUT = 'system.checkoutPackage';

export const CUSTOM_HEADING = 'heading';
export const CUSTOM_TEXT = 'text';
export const CUSTOM_IMAGE = 'image';
export const CUSTOM_BUTTON = 'button';
export const CUSTOM_DIVIDER = 'divider';
export const CUSTOM_COLUMNS = 'columns';
export const CUSTOM_CARD = 'card';
export const CUSTOM_SECTION = 'section';

export type SystemBlockType =
  | typeof SYSTEM_TITLE
  | typeof SYSTEM_DESCRIPTION
  | typeof SYSTEM_PRICE
  | typeof SYSTEM_REMAINING
  | typeof SYSTEM_CHECKOUT;

export type CustomBlockType =
  | typeof CUSTOM_HEADING
  | typeof CUSTOM_TEXT
  | typeof CUSTOM_IMAGE
  | typeof CUSTOM_BUTTON
  | typeof CUSTOM_DIVIDER
  | typeof CUSTOM_COLUMNS
  | typeof CUSTOM_CARD
  | typeof CUSTOM_SECTION;

export type PageBlockType = SystemBlockType | CustomBlockType;

export interface PageBlock {
  id: string;
  type: PageBlockType;
  locked?: boolean;
  props?: Record<string, string | number | boolean | null | undefined>;
  columns?: PageBlock[][];
  children?: PageBlock[];
}

export interface PageLayout {
  version: number;
  blocks: PageBlock[];
}

export const CUSTOM_BLOCK_TYPES: CustomBlockType[] = [
  CUSTOM_HEADING,
  CUSTOM_TEXT,
  CUSTOM_IMAGE,
  CUSTOM_BUTTON,
  CUSTOM_DIVIDER,
  CUSTOM_COLUMNS,
  CUSTOM_CARD,
  CUSTOM_SECTION,
];

export const SYSTEM_BLOCK_TYPES: SystemBlockType[] = [
  SYSTEM_TITLE,
  SYSTEM_DESCRIPTION,
  SYSTEM_PRICE,
  SYSTEM_REMAINING,
  SYSTEM_CHECKOUT,
];

export const KNOWN_BLOCK_TYPES: PageBlockType[] = [
  ...SYSTEM_BLOCK_TYPES,
  ...CUSTOM_BLOCK_TYPES,
];
