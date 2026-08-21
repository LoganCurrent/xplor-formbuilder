import { createDefaultLayout } from '@/utils/landingPageLayout';
import {
  cloneDesignSnapshot,
  coalesceKeyForBlockProps,
  coalesceKeyForChromeField,
  coalesceKeyForPageCopy,
  createDesignHistory,
  type DesignDocumentSnapshot,
} from '@/utils/landingPageDesignHistory';

function snapshot(
  overrides: Partial<DesignDocumentSnapshot> = {}
): DesignDocumentSnapshot {
  return {
    pageLayout: createDefaultLayout(),
    pageCopy: { name: 'Camp' },
    formFields: { 'key-page-color': '#fff' },
    selectedBlockId: 'sys-title',
    ...overrides,
  };
}

describe('landingPageDesignHistory', () => {
  it('clones snapshots so later mutations do not alias history', () => {
    const original = snapshot({ pageCopy: { name: 'A' } });
    const cloned = cloneDesignSnapshot(original);
    cloned.pageCopy.name = 'B';
    cloned.formFields['key-page-color'] = '#000';
    expect(original.pageCopy.name).toBe('A');
    expect(original.formFields['key-page-color']).toBe('#fff');
  });

  it('builds coalesce keys for spacing, color, size, and text', () => {
    expect(
      coalesceKeyForBlockProps('b1', { paddingTop: 12, marginLeft: 4 })
    ).toBe('spacing:b1');
    expect(coalesceKeyForBlockProps('b1', { color: '#000' })).toBe(
      'color:b1:color'
    );
    expect(coalesceKeyForBlockProps('b1', { fontSize: 20 })).toBe(
      'size:b1:fontSize'
    );
    expect(coalesceKeyForBlockProps('b1', { borderRadius: 8 })).toBe(
      'size:b1:borderRadius'
    );
    expect(coalesceKeyForBlockProps('b1', { minHeight: 240 })).toBe(
      'size:b1:minHeight'
    );
    expect(coalesceKeyForBlockProps('b1', { text: 'Hi' })).toBe('text:b1:text');
    expect(coalesceKeyForBlockProps('b1', { align: 'left' })).toBeUndefined();
    expect(coalesceKeyForPageCopy('button_color')).toBe('color:page:button_color');
    expect(coalesceKeyForPageCopy('name')).toBe('text:page:name');
    expect(coalesceKeyForChromeField('color', 'key-page-color')).toBe(
      'chrome:color:key-page-color'
    );
    expect(
      coalesceKeyForChromeField('font-family', 'key-page-font-family')
    ).toBeUndefined();
  });

  it('undoes and redoes discrete pushes', () => {
    const history = createDesignHistory();
    const start = snapshot({ pageCopy: { name: 'Start' } });
    history.push(start);
    const middle = snapshot({ pageCopy: { name: 'Middle' } });
    const undone = history.undo(middle);
    expect(undone?.pageCopy.name).toBe('Start');
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(true);
    const redone = history.redo(undone as DesignDocumentSnapshot);
    expect(redone?.pageCopy.name).toBe('Middle');
  });

  it('coalesces the same key within the time window into one undo step', () => {
    let now = 0;
    const history = createDesignHistory({
      now: () => now,
      coalesceMs: 400,
    });
    const start = snapshot({ pageCopy: { name: 'Start' } });
    expect(history.push(start, { coalesceKey: 'spacing:b1' })).toBe(true);
    now = 100;
    expect(
      history.push(snapshot({ pageCopy: { name: 'Drag 1' } }), {
        coalesceKey: 'spacing:b1',
      })
    ).toBe(false);
    now = 200;
    expect(
      history.push(snapshot({ pageCopy: { name: 'Drag 2' } }), {
        coalesceKey: 'spacing:b1',
      })
    ).toBe(false);
    const undone = history.undo(snapshot({ pageCopy: { name: 'Drag 2' } }));
    expect(undone?.pageCopy.name).toBe('Start');
    expect(history.canUndo).toBe(false);
  });

  it('starts a new step when the coalesce key changes', () => {
    const history = createDesignHistory({ now: () => 0 });
    history.push(snapshot({ pageCopy: { name: 'A' } }), {
      coalesceKey: 'spacing:b1',
    });
    history.push(snapshot({ pageCopy: { name: 'B' } }), {
      coalesceKey: 'color:b1:color',
    });
    expect(history.past).toHaveLength(2);
  });

  it('starts a new step after the coalesce window expires', () => {
    let now = 0;
    const history = createDesignHistory({
      now: () => now,
      coalesceMs: 400,
    });
    history.push(snapshot({ pageCopy: { name: 'A' } }), {
      coalesceKey: 'spacing:b1',
    });
    now = 401;
    history.push(snapshot({ pageCopy: { name: 'B' } }), {
      coalesceKey: 'spacing:b1',
    });
    expect(history.past).toHaveLength(2);
  });

  it('keeps coalescing while a named gesture is open', () => {
    let now = 0;
    const history = createDesignHistory({
      now: () => now,
      coalesceMs: 400,
    });
    history.push(snapshot({ pageCopy: { name: 'A' } }), {
      coalesceKey: 'color:b1:color',
    });
    history.beginGesture('color:b1:color');
    now = 2000;
    expect(
      history.push(snapshot({ pageCopy: { name: 'B' } }), {
        coalesceKey: 'color:b1:color',
      })
    ).toBe(false);
    history.endGesture();
    now = 2001;
    expect(
      history.push(snapshot({ pageCopy: { name: 'C' } }), {
        coalesceKey: 'color:b1:color',
      })
    ).toBe(true);
  });

  it('flushes the open gesture when undo runs', () => {
    const history = createDesignHistory();
    history.push(snapshot({ pageCopy: { name: 'A' } }), {
      coalesceKey: 'text:b1:text',
    });
    history.beginGesture('text:b1:text');
    const undone = history.undo(snapshot({ pageCopy: { name: 'Typing' } }));
    expect(undone?.pageCopy.name).toBe('A');
    expect(history.openGestureKey).toBeNull();
  });

  it('clears redo when a new change is pushed', () => {
    const history = createDesignHistory();
    history.push(snapshot({ pageCopy: { name: 'A' } }));
    history.undo(snapshot({ pageCopy: { name: 'B' } }));
    expect(history.canRedo).toBe(true);
    history.push(snapshot({ pageCopy: { name: 'C' } }));
    expect(history.canRedo).toBe(false);
  });

  it('caps the past stack', () => {
    const history = createDesignHistory({ limit: 3 });
    history.push(snapshot({ selectedBlockId: '1' }));
    history.push(snapshot({ selectedBlockId: '2' }));
    history.push(snapshot({ selectedBlockId: '3' }));
    history.push(snapshot({ selectedBlockId: '4' }));
    expect(history.past).toHaveLength(3);
    expect(history.past[0].selectedBlockId).toBe('2');
  });
});
