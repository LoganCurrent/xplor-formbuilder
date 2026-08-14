export const LP_EDITOR_SOURCE = 'brandbot-lp-editor';
export const LP_RUNTIME_SOURCE = 'brandbot-lp-runtime';

export const DESIGN_MODE_WINDOW_FLAG = '__BRANDBOT_DESIGN_MODE__';

export type LpEditorMessageType =
  | 'init'
  | 'setLayout'
  | 'select'
  | 'drop'
  | 'updateBlock'
  | 'removeBlock'
  | 'moveBlock'
  | 'dragStart'
  | 'dragEnd';

export type LpRuntimeMessageType =
  | 'ready'
  | 'select'
  | 'drop'
  | 'slots'
  | 'layout';

export interface LpDropSlot {
  afterId: string | null;
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface LpEditorMessage {
  source: typeof LP_EDITOR_SOURCE;
  type: LpEditorMessageType;
  layout?: unknown;
  id?: string | null;
  afterId?: string | null;
  blockType?: string;
  props?: Record<string, unknown>;
}

export interface LpRuntimeMessage {
  source: typeof LP_RUNTIME_SOURCE;
  type: LpRuntimeMessageType;
  layout?: unknown;
  id?: string | null;
  afterId?: string | null;
  slots?: LpDropSlot[];
}

export function isRuntimeMessage(data: unknown): data is LpRuntimeMessage {
  return Boolean(
    data &&
      typeof data === 'object' &&
      (data as LpRuntimeMessage).source === LP_RUNTIME_SOURCE
  );
}

export function editorMessage(
  type: LpEditorMessageType,
  extra: Partial<LpEditorMessage> = {}
): LpEditorMessage {
  return {
    source: LP_EDITOR_SOURCE,
    type,
    ...extra,
  };
}

export function injectDesignModeFlag(html: string): string {
  if (!html || html.includes(DESIGN_MODE_WINDOW_FLAG)) {
    return html;
  }
  const flagScript = `<script>window.${DESIGN_MODE_WINDOW_FLAG}=true;</script>`;
  if (html.includes('<div id="app"')) {
    return html.replace('<div id="app"', `${flagScript}<div id="app"`);
  }
  return flagScript + html;
}
