import {
  CUSTOM_BUTTON,
  CUSTOM_COLUMNS,
  CUSTOM_HEADING,
  PAGE_LAYOUT_TEMPLATE_KEY,
  SYSTEM_CHECKOUT,
  SYSTEM_DESCRIPTION,
  SYSTEM_TITLE,
  canDropInColumn,
  createCustomBlock,
  createDefaultLayout,
  defaultSpacingForType,
  ensureCheckoutPackageLast,
  insertBlockAfter,
  isEmptyEditableText,
  moveBlockAfter,
  paddingStyleFromBlock,
  parsePageLayout,
  plainTextFromHtml,
  removeBlock,
  sanitizeInlineHtml,
  shouldDeleteEmptyTextBlock,
  spacingStyleFromBlock,
  stringifyPageLayout,
  updateBlockProps,
  nearestDropSlot,
} from '@/utils/landingPageLayout';

describe('landingPageLayout', () => {
  it('parses a template key string and preserves block order', () => {
    const raw = JSON.stringify({
      version: 1,
      blocks: [
        { id: 'sys-checkout', type: SYSTEM_CHECKOUT, locked: true },
        { id: 'sys-title', type: SYSTEM_TITLE, locked: true },
      ],
    });
    const layout = parsePageLayout(raw);
    expect(layout.blocks[0].type).toBe(SYSTEM_CHECKOUT);
    expect(layout.blocks[1].type).toBe(SYSTEM_TITLE);
  });

  it('returns null for the empty spike payload', () => {
    expect(parsePageLayout('{"version":1,"blocks":[]}')).toBeNull();
    expect(parsePageLayout(undefined)).toBeNull();
  });

  it('inserts a heading after the title', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    heading.props.text = 'Between';
    const layout = insertBlockAfter(createDefaultLayout(), 'sys-title', heading);
    expect(layout.blocks[1].id).toBe(heading.id);
    expect(layout.blocks[1].props.text).toBe('Between');
    expect(layout.blocks[layout.blocks.length - 1].type).toBe(SYSTEM_CHECKOUT);
  });

  it('does not remove locked blocks, but does allow moving them', () => {
    const original = createDefaultLayout();
    expect(removeBlock(original, 'sys-title').blocks[0].id).toBe('sys-title');
    const moved = moveBlockAfter(original, 'sys-checkout', null);
    expect(moved.blocks[0].type).toBe(SYSTEM_CHECKOUT);
  });

  it('updates custom block props and stringifies under the template key', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', heading);
    layout = updateBlockProps(layout, heading.id, { fontSize: 32, color: '#ff0000' });
    const block = layout.blocks.find((item) => item.id === heading.id);
    expect(block.props.fontSize).toBe(32);
    expect(block.props.color).toBe('#ff0000');
    const encoded = stringifyPageLayout(layout);
    expect(encoded).toContain('heading');
    expect(PAGE_LAYOUT_TEMPLATE_KEY).toBe('key-page-layout');
  });

  it('defaults new headings and system blocks to center alignment', () => {
    expect(createCustomBlock(CUSTOM_HEADING).props.align).toBe('center');
    expect(createDefaultLayout().blocks[0].props.align).toBe('center');
  });

  it('uses current layout spacing as defaults and applies prop overrides', () => {
    expect(defaultSpacingForType(SYSTEM_TITLE).marginBottom).toBe(8);
    expect(defaultSpacingForType(CUSTOM_HEADING).marginBottom).toBe(8);
    expect(
      spacingStyleFromBlock({
        type: CUSTOM_HEADING,
        props: { marginTop: 20, paddingLeft: 8 },
      })
    ).toEqual(
      expect.objectContaining({
        marginTop: '20px',
        marginBottom: '8px',
      })
    );
    expect(
      spacingStyleFromBlock({
        type: CUSTOM_HEADING,
        props: { marginTop: 20, paddingLeft: 8 },
      }).paddingLeft
    ).toBeUndefined();
    expect(
      paddingStyleFromBlock({
        type: CUSTOM_BUTTON,
        props: { paddingTop: 24, paddingLeft: 32 },
      })
    ).toEqual({
      paddingTop: '24px',
      paddingRight: '20px',
      paddingBottom: '12px',
      paddingLeft: '32px',
    });
    expect(defaultSpacingForType(SYSTEM_CHECKOUT).paddingTop).toBe(12);
    expect(
      paddingStyleFromBlock({
        type: SYSTEM_CHECKOUT,
        props: { paddingBottom: 28 },
      })
    ).toEqual({
      paddingTop: '12px',
      paddingRight: '20px',
      paddingBottom: '28px',
      paddingLeft: '20px',
    });
  });

  it('inserts a heading into a columns block and does not nest columns', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    const heading = createCustomBlock(CUSTOM_HEADING);
    heading.props.text = 'Left col';
    layout = insertBlockAfter(layout, null, heading, {
      parentId: columns.id,
      columnIndex: 0,
    });
    expect(layout.blocks[1].columns[0][0].props.text).toBe('Left col');
    expect(canDropInColumn(CUSTOM_COLUMNS)).toBe(false);
    expect(canDropInColumn(SYSTEM_TITLE)).toBe(true);
    const title = layout.blocks.find((block) => block.id === 'sys-title');
    layout = moveBlockAfter(layout, 'sys-title', null, {
      parentId: columns.id,
      columnIndex: 1,
    });
    expect(layout.blocks[0].id).not.toBe('sys-title');
    expect(layout.blocks[0].columns[1][0].id).toBe(title.id);
    const nested = createCustomBlock(CUSTOM_COLUMNS);
    const rejected = insertBlockAfter(layout, null, nested, {
      parentId: columns.id,
      columnIndex: 1,
    });
    const columnBlock = rejected.blocks.find((block) => block.id === columns.id);
    expect(columnBlock.columns.flat().some((block) => block.type === CUSTOM_COLUMNS)).toBe(
      false
    );
  });

  it('moves leftover blocks into the last column when shrinking from 3 to 2', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    layout = updateBlockProps(layout, columns.id, { count: 3 });
    const extra = createCustomBlock(CUSTOM_HEADING);
    extra.props.text = 'Third';
    layout = insertBlockAfter(layout, null, extra, {
      parentId: columns.id,
      columnIndex: 2,
    });
    layout = updateBlockProps(layout, columns.id, { count: 2 });
    const updated = layout.blocks.find((block) => block.id === columns.id);
    expect(updated.props.count).toBe(2);
    expect(updated.columns).toHaveLength(2);
    expect(updated.columns[1][0].props.text).toBe('Third');
  });

  it('parses a default title nested in columns and does not duplicate checkout', () => {
    const layout = parsePageLayout({
      version: 1,
      blocks: [
        {
          id: 'cols',
          type: CUSTOM_COLUMNS,
          props: { count: 2 },
          columns: [
            [{ id: 'sys-title', type: SYSTEM_TITLE, locked: true }],
            [{ id: 'sys-checkout', type: SYSTEM_CHECKOUT, locked: true }],
          ],
        },
      ],
    });
    expect(layout.blocks[0].columns[0][0].type).toBe(SYSTEM_TITLE);
    expect(layout.blocks[0].columns[1][0].type).toBe(SYSTEM_CHECKOUT);
    expect(
      layout.blocks.filter((block) => block.type === SYSTEM_CHECKOUT)
    ).toHaveLength(0);
    const ensured = ensureCheckoutPackageLast(layout);
    expect(
      ensured.blocks.filter((block) => block.type === SYSTEM_CHECKOUT)
    ).toHaveLength(0);
  });

  it('keeps the price block if a column drop target is invalid', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    layout = moveBlockAfter(layout, 'sys-price', null, {
      parentId: 'missing-columns',
      columnIndex: 0,
    });
    expect(layout.blocks.some((block) => block.id === 'sys-price')).toBe(true);
  });

  it('keeps locked fields when a columns block is deleted', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    const heading = createCustomBlock(CUSTOM_HEADING);
    heading.props.text = 'Custom heading';
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    layout = moveBlockAfter(layout, 'sys-title', null, {
      parentId: columns.id,
      columnIndex: 0,
    });
    layout = moveBlockAfter(layout, 'sys-description', null, {
      parentId: columns.id,
      columnIndex: 1,
    });
    layout = insertBlockAfter(layout, null, heading, {
      parentId: columns.id,
      columnIndex: 0,
    });
    layout = removeBlock(layout, columns.id);
    expect(layout.blocks.some((block) => block.id === columns.id)).toBe(false);
    expect(layout.blocks.some((block) => block.id === heading.id)).toBe(false);
    expect(layout.blocks.find((block) => block.type === SYSTEM_TITLE)?.id).toBe(
      'sys-title'
    );
    expect(
      layout.blocks.find((block) => block.type === SYSTEM_DESCRIPTION)?.id
    ).toBe('sys-description');
  });

  it('restores missing default fields after a columns block is deleted', () => {
    const layout = removeBlock(
      {
        version: 1,
        blocks: [
          {
            id: 'cols',
            type: CUSTOM_COLUMNS,
            locked: false,
            props: { count: 2 },
            columns: [[], []],
          },
        ],
      },
      'cols'
    );
    expect(layout.blocks.some((block) => block.type === SYSTEM_TITLE)).toBe(
      true
    );
    expect(
      layout.blocks.some((block) => block.type === SYSTEM_DESCRIPTION)
    ).toBe(true);
    expect(layout.blocks.some((block) => block.type === SYSTEM_CHECKOUT)).toBe(
      true
    );
  });

  it('moves price into a columns block', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    layout = moveBlockAfter(layout, 'sys-price', null, {
      parentId: columns.id,
      columnIndex: 0,
    });
    const columnBlock = layout.blocks.find((block) => block.id === columns.id);
    expect(columnBlock.columns[0][0].id).toBe('sys-price');
    expect(layout.blocks.some((block) => block.id === 'sys-price')).toBe(false);
  });

  it('treats whitespace and empty tags as empty editable text', () => {
    expect(isEmptyEditableText('')).toBe(true);
    expect(isEmptyEditableText('   ')).toBe(true);
    expect(isEmptyEditableText('<b></b>')).toBe(true);
    expect(isEmptyEditableText('<i>  </i>')).toBe(true);
    expect(isEmptyEditableText('Hello')).toBe(false);
    expect(isEmptyEditableText('<b>Hi</b>')).toBe(false);
    expect(plainTextFromHtml('<b>Hi</b>')).toBe('Hi');
    expect(plainTextFromHtml('<u>Hi</u>')).toBe('Hi');
    expect(plainTextFromHtml('<s>Bye</s>')).toBe('Bye');
  });

  it('keeps bold, italic, underline, and strikethrough tags in inline html', () => {
    expect(sanitizeInlineHtml('<b>Hi</b>')).toBe('<b>Hi</b>');
    expect(sanitizeInlineHtml('<u>Hi</u>')).toBe('<u>Hi</u>');
    expect(sanitizeInlineHtml('<s>Hi</s>')).toBe('<s>Hi</s>');
    expect(sanitizeInlineHtml('<script>x</script><i>Hi</i>')).toBe('<i>Hi</i>');
    expect(sanitizeInlineHtml('<span onclick="x">Hi</span>')).toBe('Hi');
  });

  it('only auto-deletes unlocked heading and text blocks', () => {
    expect(
      shouldDeleteEmptyTextBlock({
        id: 'h1',
        type: CUSTOM_HEADING,
        locked: false,
        props: { text: '' },
      })
    ).toBe(true);
    expect(
      shouldDeleteEmptyTextBlock({
        id: 'h1',
        type: CUSTOM_HEADING,
        locked: false,
        props: { text: 'Heading' },
      })
    ).toBe(false);
    expect(
      shouldDeleteEmptyTextBlock({
        id: 'btn',
        type: CUSTOM_BUTTON,
        locked: false,
        props: { text: '' },
      })
    ).toBe(false);
    expect(
      shouldDeleteEmptyTextBlock({
        id: 'sys-title',
        type: SYSTEM_TITLE,
        locked: true,
        props: { text: '' },
      })
    ).toBe(false);
  });

  it('picks the closest drop slot to the pointer', () => {
    const slots = [
      { afterId: null, x: 100, y: 40 },
      { afterId: 'sys-title', x: 100, y: 120 },
      { afterId: 'sys-price', x: 100, y: 280 },
    ];
    expect(nearestDropSlot(slots, 110, 270)?.afterId).toBe('sys-price');
    expect(nearestDropSlot(slots, 90, 50)?.afterId).toBe(null);
    expect(nearestDropSlot([], 0, 0)).toBeNull();
  });
});
