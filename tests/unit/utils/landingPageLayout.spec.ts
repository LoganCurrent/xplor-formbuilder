import {
  CHECKOUT_CARD_ID,
  CUSTOM_BUTTON,
  CUSTOM_CARD,
  CUSTOM_COLUMNS,
  CUSTOM_HEADING,
  CUSTOM_SECTION,
  PAGE_LAYOUT_TEMPLATE_KEY,
  PAGE_SECTION_ID,
  SYSTEM_CHECKOUT,
  SYSTEM_DESCRIPTION,
  SYSTEM_TITLE,
  canDropInColumn,
  checkoutChildren,
  createCustomBlock,
  createDefaultLayout,
  defaultSpacingForType,
  deletionBlockedMessage,
  ensureCheckoutPackageLast,
  findBlock,
  findCheckoutCard,
  insertBesidePageItem,
  insertBlockAfter,
  insertPageSectionInNewRow,
  moveBesidePageItem,
  resizeSectionHeight,
  cardChromeStyle,
  cardRowAlign,
  cardWidthPercent,
  checkoutCtaSizeStyle,
  contentSizeStyle,
  isCardPairedInSection,
  isEmptyEditableText,
  isInsideCheckoutCard,
  isPinGroupStart,
  isPinnedToBottom,
  moveBlockAfter,
  paddingStyleFromBlock,
  pageLayoutRows,
  parsePageLayout,
  plainTextFromHtml,
  removeBlock,
  resizeAdjacentSectionWidths,
  setSectionWidth,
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
    const children = checkoutChildren(layout);
    expect(layout.blocks[0].id).toBe(PAGE_SECTION_ID);
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
    expect(children[0].type).toBe(SYSTEM_TITLE);
    expect(children[children.length - 1].type).toBe(SYSTEM_CHECKOUT);
  });

  it('returns null for the empty spike payload', () => {
    expect(parsePageLayout('{"version":1,"blocks":[]}')).toBeNull();
    expect(parsePageLayout(undefined)).toBeNull();
  });

  it('inserts a heading after the title', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    heading.props.text = 'Between';
    const layout = insertBlockAfter(createDefaultLayout(), 'sys-title', heading);
    const children = checkoutChildren(layout);
    expect(children[1].id).toBe(heading.id);
    expect(children[1].props.text).toBe('Between');
    expect(children[children.length - 1].type).toBe(SYSTEM_CHECKOUT);
  });

  it('does not remove locked blocks, but does allow moving them', () => {
    const original = createDefaultLayout();
    expect(findBlock(removeBlock(original, 'sys-title'), 'sys-title')?.id).toBe(
      'sys-title'
    );
    const moved = moveBlockAfter(original, 'sys-title', 'sys-description');
    const children = checkoutChildren(moved);
    expect(children.findIndex((block) => block.type === SYSTEM_TITLE)).toBeGreaterThan(
      children.findIndex((block) => block.type === SYSTEM_DESCRIPTION)
    );
  });

  it('pins Buy now + footer to the last slot in its card', () => {
    const moved = moveBlockAfter(createDefaultLayout(), 'sys-checkout', null);
    const children = checkoutChildren(moved);
    expect(children[children.length - 1].type).toBe(SYSTEM_CHECKOUT);
    expect(children[0].type).not.toBe(SYSTEM_CHECKOUT);
  });

  it('updates custom block props and stringifies under the template key', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', heading);
    layout = updateBlockProps(layout, heading.id, { fontSize: 32, color: '#ff0000' });
    const block = findBlock(layout, heading.id);
    expect(block.props.fontSize).toBe(32);
    expect(block.props.color).toBe('#ff0000');
    const encoded = stringifyPageLayout(layout);
    expect(encoded).toContain('heading');
    expect(PAGE_LAYOUT_TEMPLATE_KEY).toBe('key-page-layout');
  });

  it('defaults new headings and system blocks to center alignment', () => {
    expect(createCustomBlock(CUSTOM_HEADING).props.align).toBe('center');
    expect(checkoutChildren(createDefaultLayout())[0].props.align).toBe(
      'center'
    );
  });

  it('uses current layout spacing as defaults and applies prop overrides', () => {
    expect(defaultSpacingForType(SYSTEM_TITLE).marginBottom).toBe(0);
    expect(defaultSpacingForType(CUSTOM_HEADING).marginBottom).toBe(0);
    expect(
      spacingStyleFromBlock({
        type: CUSTOM_HEADING,
        props: { marginTop: 20, paddingLeft: 8 },
      })
    ).toEqual(
      expect.objectContaining({
        marginTop: '20px',
        marginBottom: '0px',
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
    expect(findBlock(layout, columns.id).columns[0][0].props.text).toBe(
      'Left col'
    );
    expect(canDropInColumn(CUSTOM_COLUMNS)).toBe(false);
    expect(canDropInColumn(SYSTEM_TITLE)).toBe(true);
    const title = findBlock(layout, 'sys-title');
    layout = moveBlockAfter(layout, 'sys-title', null, {
      parentId: columns.id,
      columnIndex: 1,
    });
    expect(findBlock(layout, 'sys-title')?.id).toBe(title.id);
    expect(findBlock(layout, columns.id).columns[1][0].id).toBe(title.id);
    const nested = createCustomBlock(CUSTOM_COLUMNS);
    const rejected = insertBlockAfter(layout, null, nested, {
      parentId: columns.id,
      columnIndex: 1,
    });
    const columnBlock = findBlock(rejected, columns.id);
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
    const updated = findBlock(layout, columns.id);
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
    const columnsBlock = findBlock(layout, 'cols');
    expect(columnsBlock.columns[0][0].type).toBe(SYSTEM_TITLE);
    expect(columnsBlock.columns[1][0].type).toBe(SYSTEM_CHECKOUT);
    expect(layout.blocks.filter((block) => block.type === SYSTEM_CHECKOUT)).toHaveLength(
      0
    );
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
    expect(Boolean(findBlock(layout, 'sys-price'))).toBe(true);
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
    expect(Boolean(findBlock(layout, columns.id))).toBe(false);
    expect(Boolean(findBlock(layout, heading.id))).toBe(false);
    expect(findBlock(layout, 'sys-title')?.id).toBe('sys-title');
    expect(findBlock(layout, 'sys-description')?.id).toBe('sys-description');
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
    expect(Boolean(findBlock(layout, 'sys-title'))).toBe(true);
    expect(Boolean(findBlock(layout, 'sys-description'))).toBe(true);
    expect(Boolean(findBlock(layout, 'sys-checkout'))).toBe(true);
  });

  it('moves price into a columns block', () => {
    const columns = createCustomBlock(CUSTOM_COLUMNS);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', columns);
    layout = moveBlockAfter(layout, 'sys-price', null, {
      parentId: columns.id,
      columnIndex: 0,
    });
    const columnBlock = findBlock(layout, columns.id);
    expect(columnBlock.columns[0][0].id).toBe('sys-price');
    expect(checkoutChildren(layout).some((block) => block.id === 'sys-price')).toBe(
      false
    );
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

  it('wraps existing pages in a locked checkout card', () => {
    const layout = createDefaultLayout();
    expect(layout.blocks).toHaveLength(1);
    expect(findCheckoutCard(layout)?.locked).toBe(true);
    expect(checkoutChildren(layout).map((block) => block.type)).toEqual([
      SYSTEM_TITLE,
      SYSTEM_DESCRIPTION,
      'system.price',
      'system.remaining',
      SYSTEM_CHECKOUT,
    ]);
  });

  it('lets system fields live on any card', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBlockAfter(createDefaultLayout(), CHECKOUT_CARD_ID, extra);
    layout = moveBlockAfter(layout, 'sys-title', null, { parentId: extra.id });
    expect(findBlock(layout, 'sys-title')?.id).toBe('sys-title');
    expect(isInsideCheckoutCard(layout, 'sys-title')).toBe(false);
    expect(
      (findBlock(layout, extra.id)?.children || []).some(
        (block) => block.id === 'sys-title'
      )
    ).toBe(true);
  });

  it('promotes a card dropped onto inner checkout content onto the page section', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const layout = insertBlockAfter(createDefaultLayout(), 'sys-title', extra);
    expect(layout.blocks[0].id).toBe(PAGE_SECTION_ID);
    expect(layout.blocks[0].children?.map((block) => block.id)).toEqual([
      CHECKOUT_CARD_ID,
      extra.id,
    ]);
  });

  it('lets extra cards sit on the page section instead of nesting', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const nested = createCustomBlock(CUSTOM_CARD);
    let layout = insertBlockAfter(createDefaultLayout(), CHECKOUT_CARD_ID, extra);
    expect(layout.blocks[0].children?.map((block) => block.id)).toEqual([
      CHECKOUT_CARD_ID,
      extra.id,
    ]);
    layout = insertBlockAfter(layout, null, nested, { parentId: extra.id });
    expect(layout.blocks[0].children?.map((block) => block.id)).toEqual([
      CHECKOUT_CARD_ID,
      extra.id,
      nested.id,
    ]);
  });

  it('places sections on the page and resizes a shared border', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    const rows = pageLayoutRows(layout.blocks);
    expect(rows.some((row) => row.length === 2)).toBe(true);
    layout = resizeAdjacentSectionWidths(layout, left.id, right.id, 40);
    expect(findBlock(layout, left.id)?.props.width).toBe(40);
    expect(findBlock(layout, right.id)?.props.width).toBe(60);
  });

  it('clamps section width to 20–80 in a pair and 20–100 when alone', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    layout = setSectionWidth(layout, left.id, 10);
    expect(findBlock(layout, left.id)?.props.width).toBe(20);
    expect(findBlock(layout, right.id)?.props.width).toBe(80);
    layout = setSectionWidth(layout, left.id, 90);
    expect(findBlock(layout, left.id)?.props.width).toBe(80);
    expect(findBlock(layout, right.id)?.props.width).toBe(20);
    layout = setSectionWidth(layout, left.id, '');
    expect(findBlock(layout, left.id)?.props.width).toBe(20);

    const solo = createCustomBlock(CUSTOM_SECTION);
    solo.props.width = 100;
    let soloLayout = insertPageSectionInNewRow(
      createDefaultLayout(),
      PAGE_SECTION_ID,
      'after',
      solo
    );
    soloLayout = setSectionWidth(soloLayout, solo.id, 100);
    expect(findBlock(soloLayout, solo.id)?.props.width).toBe(100);
    soloLayout = setSectionWidth(soloLayout, solo.id, 10);
    expect(findBlock(soloLayout, solo.id)?.props.width).toBe(20);
  });

  it('does not remove the checkout card', () => {
    const layout = removeBlock(createDefaultLayout(), CHECKOUT_CARD_ID);
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
  });

  it('lists every required field when deleting a card or section is blocked', () => {
    const layout = createDefaultLayout();
    expect(deletionBlockedMessage(layout.blocks[0])).toBe(
      'You cannot delete this section as it contains one or more required fields (title, description, price, remaining spots field, checkout button).'
    );
    expect(deletionBlockedMessage(findCheckoutCard(layout))).toBe(
      'You cannot delete this card as it contains one or more required fields (title, description, price, remaining spots field, checkout button).'
    );
  });

  it('deletes the checkout card after default fields move onto another card', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBlockAfter(createDefaultLayout(), CHECKOUT_CARD_ID, extra);
    const ids = [
      'sys-title',
      'sys-description',
      'sys-price',
      'sys-remaining',
      'sys-checkout',
    ];
    ids.forEach((id) => {
      layout = moveBlockAfter(layout, id, null, { parentId: extra.id });
    });
    layout = removeBlock(layout, CHECKOUT_CARD_ID);
    expect(findCheckoutCard(layout)).toBeNull();
    expect(findBlock(layout, 'sys-title')?.id).toBe('sys-title');
    expect(findBlock(layout, extra.id)?.children?.map((block) => block.id)).toEqual(
      expect.arrayContaining(ids)
    );
  });

  it('splits the page section 50/50 when inserting a section beside checkout', () => {
    const extra = createCustomBlock(CUSTOM_SECTION);
    const layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    const rows = pageLayoutRows(layout.blocks);
    const pair = rows.find((row) => row.length === 2);
    expect(pair).toBeTruthy();
    expect(pair.map((block) => block.type)).toEqual([
      CUSTOM_SECTION,
      CUSTOM_SECTION,
    ]);
    expect(pair[0].props.width).toBe(50);
    expect(pair[1].props.width).toBe(50);
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
    expect(findBlock(layout, extra.id)?.id).toBe(extra.id);
  });

  it('inserts a 100% section as a new row above or below', () => {
    const section = createCustomBlock(CUSTOM_SECTION);
    const layout = insertBlockAfter(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      section
    );
    expect(layout.blocks.map((block) => block.type)).toEqual([
      CUSTOM_SECTION,
      CUSTOM_SECTION,
    ]);
    expect(findBlock(layout, section.id)?.props.width).toBe(100);
    const rows = pageLayoutRows(layout.blocks);
    expect(rows).toHaveLength(2);
  });

  it('refuses left of an existing pair instead of inserting a third column', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    const extra = createCustomBlock(CUSTOM_SECTION);
    layout = insertBesidePageItem(layout, left.id, 'left', extra);
    expect(findBlock(layout, extra.id)).toBeNull();
    const rows = pageLayoutRows(layout.blocks);
    const pair = rows.find((row) => row.length === 2);
    expect(pair?.map((block) => block.id)).toEqual([left.id, right.id]);
  });

  it('clips a left/right drop to 47% with 2% gutters and honors side', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    const section = layout.blocks[0];
    expect(section.children?.map((block) => block.id)).toEqual([
      CHECKOUT_CARD_ID,
      extra.id,
    ]);
    expect(cardWidthPercent(findCheckoutCard(layout))).toBe(47);
    expect(cardWidthPercent(findBlock(layout, extra.id))).toBe(47);
    expect(isCardPairedInSection(section.children, extra.id)).toBe(true);
    const first = cardChromeStyle(findCheckoutCard(layout), { paired: true });
    const last = cardChromeStyle(findBlock(layout, extra.id), {
      paired: true,
      lastInRow: true,
    });
    expect(first.width).toBe('47%');
    expect(first.marginLeft).toBe('2%');
    expect(first.marginRight).toBe('0');
    expect(last.marginLeft).toBe('2%');
    expect(last.marginRight).toBe('2%');

    const onLeft = createCustomBlock(CUSTOM_CARD);
    const leftLayout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'left',
      onLeft
    );
    expect(leftLayout.blocks[0].children?.map((block) => block.id)).toEqual([
      onLeft.id,
      CHECKOUT_CARD_ID,
    ]);
  });

  it('moves the outer gutter when a paired row is right-aligned', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = updateBlockProps(layout, extra.id, { align: 'right' });
    expect(findCheckoutCard(layout)?.props?.align).toBe('right');
    const children = layout.blocks[0].children;
    const first = cardChromeStyle(findCheckoutCard(layout), {
      paired: true,
      rowAlign: cardRowAlign(children, CHECKOUT_CARD_ID),
    });
    const last = cardChromeStyle(findBlock(layout, extra.id), {
      paired: true,
      lastInRow: true,
      rowAlign: cardRowAlign(children, extra.id),
    });
    expect(first.marginLeft).toBe('4%');
    expect(first.marginRight).toBe('0');
    expect(last.marginLeft).toBe('2%');
    expect(last.marginRight).toBe('0');
  });

  it('flush-left paired gutters move the extra 2% to the right', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = updateBlockProps(layout, extra.id, { align: 'left' });
    const children = layout.blocks[0].children;
    const first = cardChromeStyle(findCheckoutCard(layout), {
      paired: true,
      rowAlign: cardRowAlign(children, CHECKOUT_CARD_ID),
    });
    const last = cardChromeStyle(findBlock(layout, extra.id), {
      paired: true,
      lastInRow: true,
      rowAlign: cardRowAlign(children, extra.id),
    });
    expect(first.marginLeft).toBe('0');
    expect(first.marginRight).toBe('0');
    expect(last.marginLeft).toBe('2%');
    expect(last.marginRight).toBe('4%');
  });

  it('keeps paired gutters at 100% for an uneven width split', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = updateBlockProps(layout, extra.id, { width: 70 });
    const percent = (value: string) => Number(String(value).replace('%', ''));
    const rowTotal = (
      firstStyle: Record<string, string>,
      lastStyle: Record<string, string>
    ) =>
      percent(firstStyle.marginLeft) +
      percent(firstStyle.width) +
      percent(firstStyle.marginRight) +
      percent(lastStyle.marginLeft) +
      percent(lastStyle.width) +
      percent(lastStyle.marginRight);
    (['left', 'center', 'right'] as const).forEach((align) => {
      const first = cardChromeStyle(findCheckoutCard(layout), {
        paired: true,
        rowAlign: align,
      });
      const last = cardChromeStyle(findBlock(layout, extra.id), {
        paired: true,
        lastInRow: true,
        rowAlign: align,
      });
      expect(percent(first.width)).toBe(24);
      expect(percent(last.width)).toBe(70);
      expect(rowTotal(first, last)).toBe(100);
    });
  });

  it('shrinks the sibling when a paired card is widened', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = updateBlockProps(layout, extra.id, { width: 70 });
    expect(cardWidthPercent(findBlock(layout, extra.id))).toBe(70);
    expect(cardWidthPercent(findCheckoutCard(layout))).toBe(24);
    expect(isCardPairedInSection(layout.blocks[0].children, extra.id)).toBe(
      true
    );
  });

  it('clamps a paired card so both stay on the same row', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = updateBlockProps(layout, extra.id, { width: 90 });
    expect(cardWidthPercent(findBlock(layout, extra.id))).toBe(74);
    expect(cardWidthPercent(findCheckoutCard(layout))).toBe(20);
    expect(isCardPairedInSection(layout.blocks[0].children, extra.id)).toBe(
      true
    );
  });

  it('stacks a card below without clipping widths', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'after',
      extra
    );
    expect(cardWidthPercent(findCheckoutCard(layout))).toBe(100);
    expect(cardWidthPercent(findBlock(layout, extra.id))).toBe(100);
    expect(
      isCardPairedInSection(layout.blocks[0].children, extra.id)
    ).toBe(false);
  });

  it('stacks a moved pair member onto its own full-width row', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      extra
    );
    layout = moveBesidePageItem(
      layout,
      extra.id,
      CHECKOUT_CARD_ID,
      'before'
    );
    expect(cardWidthPercent(findBlock(layout, extra.id))).toBe(100);
    expect(cardWidthPercent(findCheckoutCard(layout))).toBe(100);
    expect(
      isCardPairedInSection(layout.blocks[0].children, extra.id)
    ).toBe(false);
    expect(layout.blocks[0].children?.map((block) => block.id)).toEqual([
      extra.id,
      CHECKOUT_CARD_ID,
    ]);
  });

  it('starts a new full-width row when a third card joins a pair', () => {
    const second = createCustomBlock(CUSTOM_CARD);
    const third = createCustomBlock(CUSTOM_CARD);
    let layout = insertBesidePageItem(
      createDefaultLayout(),
      CHECKOUT_CARD_ID,
      'right',
      second
    );
    layout = insertBesidePageItem(layout, second.id, 'right', third);
    const section = layout.blocks[0];
    expect(section.children?.map((block) => block.props?.width)).toEqual([
      47,
      47,
      100,
    ]);
    expect(isCardPairedInSection(section.children, third.id)).toBe(false);
  });

  it('moves a card onto the page section beside checkout', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    let layout = insertBlockAfter(createDefaultLayout(), CHECKOUT_CARD_ID, extra);
    layout = moveBesidePageItem(layout, extra.id, CHECKOUT_CARD_ID, 'left');
    expect(layout.blocks[0].children?.map((block) => block.id)).toEqual([
      extra.id,
      CHECKOUT_CARD_ID,
    ]);
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
  });

  it('keeps a card on a section instead of wrapping it as its own page row', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const layout = insertBesidePageItem(
      createDefaultLayout(),
      PAGE_SECTION_ID,
      'right',
      extra
    );
    expect(layout.blocks.every((block) => block.type === CUSTOM_SECTION)).toBe(
      true
    );
    expect(layout.blocks.some((block) => block.type === CUSTOM_CARD)).toBe(false);
    expect(layout.blocks[0].children?.some((block) => block.id === extra.id)).toBe(
      true
    );
  });

  it('sizes the buy now button as a percent of the card', () => {
    const full = checkoutCtaSizeStyle({
      id: 'sys-checkout',
      type: SYSTEM_CHECKOUT,
      props: {},
    });
    expect(full.width).toBe('100%');
    expect(full.marginLeft).toBe('auto');
    const narrow = checkoutCtaSizeStyle({
      id: 'sys-checkout',
      type: SYSTEM_CHECKOUT,
      props: { width: 40, align: 'left' },
    });
    expect(narrow.width).toBe('40%');
    expect(narrow.marginLeft).toBe('0');
    expect(narrow.marginRight).toBe('auto');
  });

  it('applies a pixel min-height on text-sized blocks', () => {
    const tall = contentSizeStyle({
      id: 'heading-1',
      type: 'heading',
      props: { width: 40, minHeight: 72 },
    });
    expect(tall.minHeight).toBe('72px');
    expect(tall.width).toBe('40%');
  });

  it('sizes cards to the section without a max-width cap', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    expect(card.props.width).toBe(60);
    expect(card.props.minHeight).toBe(50);
    card.props.align = 'left';
    const onPage = cardChromeStyle(card);
    expect(onPage.maxWidth).toBe('100%');
    expect(onPage.width).toBe('60%');
    expect(onPage.minHeight).toBe('50%');
    expect(onPage.flex).toBe('0 0 60%');
    expect(onPage.marginLeft).toBe('0');
    expect(onPage.marginRight).toBe('auto');
    expect(onPage['--card-radius']).toBe('0px');
    const inSection = cardChromeStyle(card, { inSection: true });
    expect(inSection.maxWidth).toBe('100%');
    expect(inSection.width).toBe('60%');
  });

  it('vertically centers or stretches a card in a section', () => {
    const checkoutCard = findCheckoutCard(createDefaultLayout());
    expect(checkoutCard?.props?.verticalAlign).toBe('middle');
    expect(checkoutCard?.props?.width).toBe(60);
    expect(checkoutCard?.props?.minHeight).toBe(50);
    expect(cardChromeStyle(checkoutCard).alignSelf).toBe('center');
    expect(cardChromeStyle(checkoutCard).minHeight).toBe('50%');

    const defaults = createCustomBlock(CUSTOM_CARD);
    expect(defaults.props.verticalAlign).toBe('middle');
    expect(cardChromeStyle(defaults).alignSelf).toBe('center');
    expect(cardChromeStyle(defaults).marginLeft).toBe('auto');
    expect(cardChromeStyle(defaults).marginRight).toBe('auto');

    const middle = createCustomBlock(CUSTOM_CARD);
    middle.props.verticalAlign = 'middle';
    const middleStyle = cardChromeStyle(middle);
    expect(middleStyle.alignSelf).toBe('center');
    expect(middleStyle.flexGrow).toBeUndefined();

    const stretch = createCustomBlock(CUSTOM_CARD);
    stretch.props.verticalAlign = 'stretch';
    const stretchStyle = cardChromeStyle(stretch);
    expect(stretchStyle.alignSelf).toBe('stretch');
    expect(stretchStyle.flexGrow).toBeUndefined();
    expect(stretchStyle.display).toBe('flex');
    expect(stretchStyle.marginTop).toBeUndefined();
  });

  it('aligns inner card content and honors height percent or legacy pixels', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    card.props.contentAlign = 'center';
    card.props.minHeight = 240;
    const style = cardChromeStyle(card);
    expect(style.display).toBe('flex');
    expect(style.flexDirection).toBe('column');
    expect(style.justifyContent).toBe('center');
    expect(style.minHeight).toBe('240px');

    card.props.minHeight = 80;
    expect(cardChromeStyle(card).minHeight).toBe('80%');
    card.props.borderRadius = 12;
    expect(cardChromeStyle(card).borderRadius).toBe('12px');
    expect(cardChromeStyle(card)['--card-pad-left']).toBe('20px');
    expect(cardChromeStyle(card)['--card-pad-right']).toBe('20px');
  });

  it('defaults the page section to a light surface and locks the checkout section', () => {
    const layout = createDefaultLayout();
    expect(layout.blocks[0].type).toBe(CUSTOM_SECTION);
    expect(layout.blocks[0].props.backgroundColor).toBe('#d6ebec');
    expect(layout.blocks[0].props.minHeight).toBe(400);
    expect(layout.blocks[0].locked).toBe(true);
  });

  it('does not remove the section that holds the checkout card', () => {
    const layout = removeBlock(createDefaultLayout(), PAGE_SECTION_ID);
    expect(layout.blocks[0].id).toBe(PAGE_SECTION_ID);
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
  });

  it('hard-deletes a section and its cards', () => {
    const section = createCustomBlock(CUSTOM_SECTION);
    const card = createCustomBlock(CUSTOM_CARD);
    section.children = [card];
    let layout = insertBlockAfter(createDefaultLayout(), null, section);
    layout = removeBlock(layout, section.id);
    expect(findBlock(layout, section.id)).toBeNull();
    expect(findBlock(layout, card.id)).toBeNull();
    expect(findCheckoutCard(layout)?.id).toBe(CHECKOUT_CARD_ID);
  });

  it('expands the remaining section to 100% when a pair mate is deleted', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    layout = removeBlock(layout, left.id);
    expect(findBlock(layout, left.id)).toBeNull();
    expect(findBlock(layout, right.id)?.props.width).toBe(100);
  });

  it('inserts above/below a pair as a full-width row without splitting the pair', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    const below = createCustomBlock(CUSTOM_SECTION);
    layout = insertPageSectionInNewRow(layout, left.id, 'after', below);
    expect(findBlock(layout, below.id)?.props.width).toBe(100);
    const rows = pageLayoutRows(layout.blocks);
    const pair = rows.find((row) => row.length === 2);
    expect(pair?.map((block) => block.id)).toEqual([left.id, right.id]);
    const belowRow = rows.find(
      (row) => row.length === 1 && row[0].id === below.id
    );
    expect(belowRow).toBeTruthy();
  });

  it('refuses a third horizontal section beside a full pair', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props.width = 50;
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props.width = 50;
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    const third = createCustomBlock(CUSTOM_SECTION);
    const next = insertBesidePageItem(layout, right.id, 'right', third);
    expect(findBlock(next, third.id)).toBeNull();
    const pair = pageLayoutRows(next.blocks).find((row) => row.length === 2);
    expect(pair?.map((block) => block.id)).toEqual([left.id, right.id]);
  });

  it('pins a dropped content block immediately before checkout', () => {
    const button = createCustomBlock(CUSTOM_BUTTON);
    const layout = insertBlockAfter(createDefaultLayout(), 'sys-title', button, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    const children = checkoutChildren(layout);
    expect(children[children.length - 2].id).toBe(button.id);
    expect(children[children.length - 1].type).toBe(SYSTEM_CHECKOUT);
    expect(children[children.length - 2].props?.pinToBottom).toBe(true);
    expect(isPinnedToBottom(children[children.length - 2])).toBe(true);
    expect(isPinGroupStart(children, button.id)).toBe(true);
    expect(isPinGroupStart(children, 'sys-checkout')).toBe(false);
  });

  it('pins an existing block that is already sitting before checkout', () => {
    const button = createCustomBlock(CUSTOM_BUTTON);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-remaining', button);
    expect(checkoutChildren(layout)[checkoutChildren(layout).length - 2].id).toBe(
      button.id
    );
    layout = moveBlockAfter(layout, button.id, button.id, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    const moved = findBlock(layout, button.id);
    expect(moved?.props?.pinToBottom).toBe(true);
    const children = checkoutChildren(layout);
    expect(children[children.length - 2].id).toBe(button.id);
    expect(children[children.length - 1].type).toBe(SYSTEM_CHECKOUT);
  });

  it('clears pinToBottom when a block is dropped back into the stack', () => {
    const button = createCustomBlock(CUSTOM_BUTTON);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-title', button, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    layout = moveBlockAfter(layout, button.id, 'sys-title', {
      parentId: CHECKOUT_CARD_ID,
    });
    const moved = findBlock(layout, button.id);
    expect(moved?.props?.pinToBottom).toBeUndefined();
    expect(checkoutChildren(layout)[1].id).toBe(button.id);
  });

  it('does not pin cards, sections, or checkout', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    const layout = insertBlockAfter(createDefaultLayout(), CHECKOUT_CARD_ID, card, {
      pinToBottom: true,
    });
    expect(findBlock(layout, card.id)?.props?.pinToBottom).toBeUndefined();
    expect(isPinnedToBottom({ id: 'sys-checkout', type: SYSTEM_CHECKOUT })).toBe(
      true
    );
  });

  it('pins a content block after an already-pinned sibling', () => {
    const first = createCustomBlock(CUSTOM_BUTTON);
    const second = createCustomBlock(CUSTOM_BUTTON);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-remaining', first, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    layout = insertBlockAfter(layout, first.id, second, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    const children = checkoutChildren(layout);
    const checkoutIndex = children.findIndex(
      (block) => block.type === SYSTEM_CHECKOUT
    );
    expect(children[checkoutIndex - 2].id).toBe(first.id);
    expect(children[checkoutIndex - 1].id).toBe(second.id);
    expect(children[checkoutIndex - 1].props?.pinToBottom).toBe(true);
  });

  it('pins at the start of the pin group when afterId is the last unpinned block', () => {
    const first = createCustomBlock(CUSTOM_BUTTON);
    const second = createCustomBlock(CUSTOM_BUTTON);
    let layout = insertBlockAfter(createDefaultLayout(), 'sys-remaining', first, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    layout = insertBlockAfter(layout, 'sys-remaining', second, {
      parentId: CHECKOUT_CARD_ID,
      pinToBottom: true,
    });
    const children = checkoutChildren(layout);
    const firstIndex = children.findIndex((block) => block.id === first.id);
    const secondIndex = children.findIndex((block) => block.id === second.id);
    expect(secondIndex).toBe(firstIndex - 1);
    expect(children[secondIndex].props?.pinToBottom).toBe(true);
  });

  it('syncs min height across a horizontal section pair', () => {
    const left = createCustomBlock(CUSTOM_SECTION);
    left.props = { ...left.props, width: 50, minHeight: 400 };
    const right = createCustomBlock(CUSTOM_SECTION);
    right.props = { ...right.props, width: 50, minHeight: 400 };
    let layout = insertBlockAfter(createDefaultLayout(), null, left);
    layout = insertBlockAfter(layout, left.id, right);
    layout = resizeSectionHeight(layout, left.id, 520);
    expect(findBlock(layout, left.id)?.props.minHeight).toBe(520);
    expect(findBlock(layout, right.id)?.props.minHeight).toBe(520);
  });
});
