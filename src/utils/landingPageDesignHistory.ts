import type { PageLayout } from '@/types/landingPageLayout';

export const DESIGN_HISTORY_LIMIT = 50;
export const DESIGN_HISTORY_COALESCE_MS = 400;

export type DesignPageCopy = {
  name?: string;
  description?: string;
  button_text?: string;
  button_color?: string;
  email?: string;
  phone?: string;
  [key: string]: string | undefined;
};

export type DesignDocumentSnapshot = {
  pageLayout: PageLayout;
  pageCopy: DesignPageCopy;
  formFields: Record<string, unknown>;
  selectedBlockId: string | null;
};

export type DesignHistoryOptions = {
  now?: () => number;
  limit?: number;
  coalesceMs?: number;
};

export type PushOptions = {
  coalesceKey?: string;
};

const COLOR_PROP_KEYS = new Set([
  'color',
  'backgroundColor',
  'dividerColor',
]);
const SIZE_PROP_KEYS = new Set([
  'fontSize',
  'width',
  'minHeight',
  'borderRadius',
  'gap',
  'thickness',
  'dividerThickness',
]);
const TEXT_PROP_KEYS = new Set(['text', 'href', 'alt']);
const PAGE_COPY_TEXT_KEYS = new Set([
  'name',
  'description',
  'button_text',
  'email',
  'phone',
]);

export function cloneDesignSnapshot(
  snapshot: DesignDocumentSnapshot
): DesignDocumentSnapshot {
  return {
    pageLayout: JSON.parse(JSON.stringify(snapshot.pageLayout)),
    pageCopy: { ...snapshot.pageCopy },
    formFields: { ...snapshot.formFields },
    selectedBlockId: snapshot.selectedBlockId,
  };
}

export function coalesceKeyForBlockProps(
  blockId: string | null | undefined,
  props: Record<string, unknown>
): string | undefined {
  const id = blockId || 'block';
  const keys = Object.keys(props);
  if (
    keys.some(
      (key) => key.startsWith('margin') || key.startsWith('padding')
    )
  ) {
    return `spacing:${id}`;
  }
  const colorKey = keys.find((key) => COLOR_PROP_KEYS.has(key));
  if (colorKey) {
    return `color:${id}:${colorKey}`;
  }
  const sizeKey = keys.find((key) => SIZE_PROP_KEYS.has(key));
  if (sizeKey) {
    return `size:${id}:${sizeKey}`;
  }
  const textKey = keys.find((key) => TEXT_PROP_KEYS.has(key));
  if (textKey) {
    return `text:${id}:${textKey}`;
  }
  return undefined;
}

export function coalesceKeyForPageCopy(key: string): string | undefined {
  if (key === 'button_color') {
    return `color:page:${key}`;
  }
  if (PAGE_COPY_TEXT_KEYS.has(key)) {
    return `text:page:${key}`;
  }
  return undefined;
}

export function coalesceKeyForChromeField(
  type: string,
  key: string
): string | undefined {
  if (type === 'color') {
    return `chrome:color:${key}`;
  }
  if (type === 'number') {
    return `chrome:number:${key}`;
  }
  if (type === 'text' || type === 'long-text') {
    return `chrome:text:${key}`;
  }
  return undefined;
}

export class LandingPageDesignHistory {
  past: DesignDocumentSnapshot[] = [];
  future: DesignDocumentSnapshot[] = [];
  lastCoalesceKey: string | null = null;
  lastCoalesceAt = 0;
  openGestureKey: string | null = null;

  constructor(private options: DesignHistoryOptions = {}) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  beginGesture(key: string): void {
    this.openGestureKey = key;
  }

  endGesture(): void {
    this.openGestureKey = null;
    this.lastCoalesceKey = null;
  }

  push(current: DesignDocumentSnapshot, options?: PushOptions): boolean {
    const key = options?.coalesceKey;
    const now = this.now();
    if (this.shouldCoalesce(key, now)) {
      this.lastCoalesceKey = key || null;
      this.lastCoalesceAt = now;
      this.future = [];
      return false;
    }
    this.past.push(cloneDesignSnapshot(current));
    const limit = this.options.limit ?? DESIGN_HISTORY_LIMIT;
    if (this.past.length > limit) {
      this.past.shift();
    }
    this.future = [];
    this.lastCoalesceKey = key || null;
    this.lastCoalesceAt = now;
    return true;
  }

  undo(current: DesignDocumentSnapshot): DesignDocumentSnapshot | null {
    this.endGesture();
    if (!this.past.length) {
      return null;
    }
    this.future.push(cloneDesignSnapshot(current));
    return this.past.pop() || null;
  }

  redo(current: DesignDocumentSnapshot): DesignDocumentSnapshot | null {
    this.endGesture();
    if (!this.future.length) {
      return null;
    }
    this.past.push(cloneDesignSnapshot(current));
    return this.future.pop() || null;
  }

  private now(): number {
    return (this.options.now || Date.now)();
  }

  private shouldCoalesce(key: string | undefined, now: number): boolean {
    if (!key) {
      return false;
    }
    if (this.openGestureKey && this.openGestureKey === key) {
      return true;
    }
    const windowMs = this.options.coalesceMs ?? DESIGN_HISTORY_COALESCE_MS;
    return (
      this.lastCoalesceKey === key && now - this.lastCoalesceAt < windowMs
    );
  }
}

export function createDesignHistory(
  options?: DesignHistoryOptions
): LandingPageDesignHistory {
  return new LandingPageDesignHistory(options);
}
