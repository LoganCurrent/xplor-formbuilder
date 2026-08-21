import { shallowMount } from '@vue/test-utils';
import LandingPageDesignCanvas from '@/components/CheckoutFlows/LandingPageDesignCanvas.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { createDefaultLayout, createCustomBlock, CUSTOM_BUTTON, CUSTOM_CARD, CUSTOM_IMAGE, CUSTOM_SECTION, PAGE_SECTION_ID, findCheckoutCard, insertPageSectionInNewRow } from '@/utils/landingPageLayout';

function stubCardSplitRects(wrapper, options = {}) {
  const startY = options.startY ?? 100;
  const unpinnedHeight = options.unpinnedHeight ?? 20;
  const pinTop = options.pinTop ?? 420;
  const cardBottom = options.cardBottom ?? 500;
  const cardEl = wrapper.find('[data-card-id]').element;
  cardEl.getBoundingClientRect = () => ({
    top: startY,
    bottom: cardBottom,
    left: 100,
    right: 500,
    width: 400,
    height: cardBottom - startY,
  });
  wrapper.vm.cardAtPoint = () => cardEl;
  wrapper
    .findAll('.canvas-row:not(.canvas-row--pin-end) [data-block-id]')
    .forEach((shell, index) => {
      const top = startY + index * unpinnedHeight;
      shell.element.getBoundingClientRect = () => ({
        top,
        bottom: top + unpinnedHeight,
        left: 120,
        right: 480,
        width: 360,
        height: unpinnedHeight,
      });
    });
  wrapper.findAll('.canvas-row--pin-end [data-block-id]').forEach((shell, index) => {
    const top = pinTop + index * 40;
    shell.element.getBoundingClientRect = () => ({
      top,
      bottom: top + 40,
      left: 120,
      right: 480,
      width: 360,
      height: 40,
    });
  });
  const pinStart = wrapper.find('.canvas-row--pin-end-start');
  if (pinStart.exists()) {
    pinStart.element.getBoundingClientRect = () => ({
      top: pinTop,
      bottom: cardBottom,
      left: 100,
      right: 500,
      width: 400,
      height: cardBottom - pinTop,
    });
  }
}

function insertCheckoutChild(layout, block, index = 1) {
  const card = findCheckoutCard(layout);
  card.children.splice(index, 0, block);
  return layout;
}

function checkoutChild(layout, index = 0) {
  return findCheckoutCard(layout).children[index];
}

const checkoutflow = {
  settings: {
    name: 'Summer Camp',
    description: 'A great camp',
    button_text: 'Buy now',
    button_color: '#00152A',
    product: { price: 25 },
    currency: 'USD',
  },
};

function mountCanvas(props = {}) {
  const mocks = createDefaultMocks();
  return shallowMount(LandingPageDesignCanvas, {
    props: {
      layout: createDefaultLayout(),
      checkoutflow,
      chrome: {},
      ...props,
    },
    ...mocks,
    global: {
      ...mocks.global,
      stubs: {
        ...(mocks.global.stubs || {}),
        LandingPageInsertGhost: false,
      },
    },
  });
}

describe('LandingPageDesignCanvas.vue', () => {
  it('renders checkout copy from settings', () => {
    const wrapper = mountCanvas();
    expect(wrapper.text()).toContain('Summer Camp');
    expect(wrapper.text()).toContain('A great camp');
    expect(wrapper.text()).toContain('Buy now');
    expect(wrapper.find('.name.editable-copy').exists()).toBe(true);
    expect(wrapper.find('.pricing.locked-copy').exists()).toBe(true);
    expect(wrapper.find('.pricing.locked-copy').text()).toMatch(/\$25/);
    expect(
      wrapper.find('.block-shell--checkout .checkout-package').exists()
    ).toBe(true);
  });

  it('shows $XXX when the package has no numeric price', () => {
    const wrapper = mountCanvas({
      checkoutflow: {
        settings: {
          ...checkoutflow.settings,
          product: {},
        },
      },
    });
    expect(wrapper.find('.pricing.locked-copy').text()).toBe('$XXX');
  });

  it('shows Title and Description when those fields are empty', () => {
    const wrapper = mountCanvas({
      checkoutflow: {
        settings: {
          ...checkoutflow.settings,
          name: '',
          description: '',
        },
      },
    });
    expect(wrapper.find('.name').text()).toBe('Title');
    expect(wrapper.find('.description').text()).toBe('Description');
  });

  it('does not save Title or Description placeholder copy', async () => {
    const wrapper = mountCanvas({
      checkoutflow: {
        settings: {
          ...checkoutflow.settings,
          name: '',
          description: '',
        },
      },
    });
    await wrapper.find('.name').trigger('click');
    await wrapper.vm.$nextTick();
    const titleEditor = wrapper.find('[data-inline-editor]');
    titleEditor.element.innerHTML = 'Title';
    await titleEditor.trigger('blur');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'name',
      value: '',
    });

    await wrapper.find('.description').trigger('click');
    await wrapper.vm.$nextTick();
    const descriptionEditor = wrapper.find('[data-inline-editor]');
    descriptionEditor.element.innerHTML = 'Description';
    await descriptionEditor.trigger('blur');
    expect(wrapper.emitted('update-setting')[1][0]).toEqual({
      key: 'description',
      value: '',
    });
  });

  it('keeps bold markup when the title is committed', async () => {
    const wrapper = mountCanvas();
    await wrapper.find('.name').trigger('click');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = '<b>Summer Camp</b>';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'name',
      value: '<b>Summer Camp</b>',
    });
  });

  it('keeps header space when the logo is removed', () => {
    const wrapper = mountCanvas({
      chrome: { 'key-logo': '', 'key-page-header-color': '#ffffff' },
    });
    expect(wrapper.find('.canvas-header').exists()).toBe(true);
    expect(wrapper.find('.canvas-header img').exists()).toBe(false);
    expect(wrapper.find('.design-canvas').element.style.backgroundColor).toBe('');
  });

  it('gives sections a default min height instead of filling the canvas', () => {
    const wrapper = mountCanvas();
    const section = wrapper.vm.layout.blocks[0];
    const style = wrapper.vm.pageItemStyle(section);
    expect(style.display).toBe('flex');
    expect(style.flexDirection).toBe('row');
    expect(style.flexWrap).toBe('wrap');
    expect(style.minHeight).toBe('400px');
    expect(style.alignSelf).toBe('stretch');
  });

  it('keeps stacked full-width sections at their own height', () => {
    const layout = createDefaultLayout();
    layout.blocks.push({
      id: 'sec-below',
      type: 'section',
      props: { width: 100, minHeight: 400 },
      children: [],
    });
    const wrapper = mountCanvas({ layout });
    expect(wrapper.vm.pageRows).toHaveLength(2);
    wrapper.vm.pageRows.forEach((row) => {
      expect(row).toHaveLength(1);
      expect(wrapper.vm.pageItemStyle(row[0]).minHeight).toBe('400px');
    });
    expect(wrapper.find('.page-row').exists()).toBe(true);
  });

  it('applies the page font to existing components', () => {
    const wrapper = mountCanvas({
      chrome: { 'key-page-font-family': 'Open Sans' },
    });
    expect(wrapper.vm.pageFontLabel).toBe('Open Sans');
    expect(wrapper.vm.pageFontCss).toContain('Open Sans');
    expect(wrapper.vm.textStyle(checkoutChild(wrapper.vm.layout), { fontSize: 18 }).fontFamily).toContain(
      'Open Sans'
    );
  });

  it('previews a hovered page font on the canvas', () => {
    const wrapper = mountCanvas({
      chrome: { 'key-page-font-family': 'Avenir' },
      previewFontFamily: 'Roboto',
    });
    expect(wrapper.vm.pageFontLabel).toBe('Roboto');
    expect(
      wrapper.vm.textStyle(checkoutChild(wrapper.vm.layout), { fontSize: 18 }).fontFamily
    ).toContain('Roboto');
  });

  it('previews a hovered font on the selected component only', () => {
    const layout = createDefaultLayout();
    const wrapper = mountCanvas({
      layout,
      chrome: { 'key-page-font-family': 'Avenir' },
      previewFontFamily: 'Roboto',
      previewBlockId: 'sys-title',
    });
    expect(wrapper.vm.pageFontLabel).toBe('Avenir');
    expect(wrapper.vm.resolvedFontFamily(checkoutChild(layout, 0))).toBe('Roboto');
    expect(wrapper.vm.resolvedFontFamily(checkoutChild(layout, 1))).toBe('Avenir');
  });

  it('emits select when a system block is clicked', async () => {
    const wrapper = mountCanvas();
    await wrapper.find('.name').trigger('click');
    expect(wrapper.emitted('select')[0][0]).toBe('sys-title');
    expect(wrapper.find('.locked-copy').exists()).toBe(true);
  });

  it('does not show highlighted drop slot labels', () => {
    const wrapper = mountCanvas({ draggingType: 'heading' });
    expect(wrapper.text()).not.toContain('Drop here');
    expect(wrapper.text()).not.toContain('Drop at top');
  });

  it('opens a gap between fields while dragging', async () => {
    const wrapper = mountCanvas({ draggingType: 'heading' });
    wrapper.vm.activeAfterId = 'sys-title';
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.insert-gap.open').exists()).toBe(true);
    expect(wrapper.find('.insert-ghost').text()).toContain('Heading');
  });

  it('places a dragged component on drop', async () => {
    const wrapper = mountCanvas({ draggingType: 'text' });
    const event = { dataTransfer: { getData: () => 'text' } };
    wrapper.vm.onDrop(event, 'sys-description');
    expect(wrapper.emitted('drop')[0][0]).toEqual({
      afterId: 'sys-description',
      type: 'text',
    });
  });

  it('emits update-text after a heading is edited inline', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-heading').trigger('click');
    expect(wrapper.vm.editingBlockId).toBe('b-h');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = 'Updated';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: 'Updated',
    });
  });

  it('keeps bold markup when a heading is committed', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-heading').trigger('click');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = '<b>Hello</b>';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: '<b>Hello</b>',
    });
  });

  it('emits remove-block when an empty heading is committed', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-heading').trigger('click');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = '   ';
    await editor.trigger('blur');
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-h');
    expect(wrapper.emitted('update-text')).toBeFalsy();
  });

  it('does not remove a heading that still has default copy', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Heading' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-heading').trigger('click');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = 'Heading';
    await editor.trigger('blur');
    expect(wrapper.emitted('remove-block')).toBeFalsy();
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: 'Heading',
    });
  });

  it('uses a text cursor on editable copy', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello', align: 'center' },
    });
    const wrapper = mountCanvas({ layout });
    expect(wrapper.find('.editable-copy').exists()).toBe(true);
  });

  it('centers blocks by default', () => {
    const wrapper = mountCanvas();
    expect(wrapper.vm.blockAlign(checkoutChild(wrapper.vm.layout))).toBe('center');
    expect(wrapper.vm.alignStyle(checkoutChild(wrapper.vm.layout))).toEqual(
      expect.objectContaining({
        textAlign: 'center',
        marginBottom: '0px',
      })
    );
    expect(wrapper.vm.alignStyle(checkoutChild(wrapper.vm.layout)).paddingTop).toBeUndefined();
    expect(wrapper.vm.alignStyle(checkoutChild(wrapper.vm.layout))).toEqual(
      expect.objectContaining({
        width: '100%',
        maxWidth: '100%',
        marginLeft: 'auto',
        marginRight: 'auto',
      })
    );
  });

  it('applies custom margin on the row and padding inside a button', () => {
    const wrapper = mountCanvas();
    const title = {
      ...checkoutChild(wrapper.vm.layout),
      props: { align: 'center', marginBottom: 32, paddingLeft: 12 },
    };
    expect(wrapper.vm.alignStyle(title)).toEqual(
      expect.objectContaining({
        marginBottom: '32px',
      })
    );
    expect(wrapper.vm.alignStyle(title).paddingLeft).toBeUndefined();
    const button = {
      id: 'b-btn',
      type: 'button',
      locked: false,
      props: { text: 'Go', paddingTop: 24, paddingLeft: 40 },
    };
    expect(wrapper.vm.buttonStyle(button)).toEqual(
      expect.objectContaining({
        paddingTop: '24px',
        paddingLeft: '40px',
        paddingRight: '20px',
        paddingBottom: '12px',
        width: '100%',
        height: '100%',
        display: 'flex',
        fontSize: '16px',
      })
    );
    expect(wrapper.vm.alignStyle(button)).toEqual(
      expect.objectContaining({
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
      })
    );
    const checkout = findCheckoutCard(wrapper.vm.layout).children.find(
      (block) => block.type === 'system.checkoutPackage'
    );
    expect(wrapper.vm.checkoutButtonStyle(checkout)).toEqual(
      expect.objectContaining({
        width: '100%',
        paddingTop: '12px',
        paddingRight: '20px',
        fontSize: '16px',
        color: '#FFFFFF',
        fontWeight: 600,
      })
    );
    expect(wrapper.vm.alignStyle(checkout).paddingTop).toBeUndefined();
  });

  it('renders a 2-column grid that can open a column drop gap', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-cols',
      type: 'columns',
      locked: false,
      props: { count: 2, gap: 16, dividerColor: '#D9E7F0', dividerThickness: 1 },
      columns: [[], []],
    });
    const wrapper = mountCanvas({ layout, draggingType: 'heading' });
    wrapper.vm.onColumnPointer(
      { clientY: 0, stopPropagation: jest.fn() },
      'b-cols',
      0
    );
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.columns-grid').exists()).toBe(true);
    expect(wrapper.findAll('.column-cell')).toHaveLength(2);
    expect(wrapper.findAll('.column-divider')).toHaveLength(1);
    expect(wrapper.vm.columnsGridStyle(checkoutChild(wrapper.vm.layout, 1))).toEqual(
      expect.objectContaining({
        gridTemplateColumns: '1fr auto 1fr',
      })
    );
    expect(wrapper.vm.activeColumnDrop).toEqual({
      parentId: 'b-cols',
      columnIndex: 0,
      afterId: null,
    });
    expect(wrapper.find('.insert-ghost').text()).toContain('Heading');
    expect(wrapper.find('.column-cell.drop-target').exists()).toBe(true);
  });

  it('emits move when a default title is dropped into a column', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-cols',
      type: 'columns',
      locked: false,
      props: { count: 2, gap: 16, dividerColor: '#D9E7F0', dividerThickness: 1 },
      columns: [[], []],
    });
    const wrapper = mountCanvas({ layout });
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.onColumnPointer(
      { clientY: 0, stopPropagation: jest.fn() },
      'b-cols',
      0
    );
    expect(wrapper.vm.activeColumnDrop).toEqual({
      parentId: 'b-cols',
      columnIndex: 0,
      afterId: null,
    });
    wrapper.vm.onColumnDrop(
      {
        stopPropagation: jest.fn(),
        dataTransfer: { getData: () => 'sys-title' },
      },
      'b-cols',
      0
    );
    expect(wrapper.emitted('move')[0][0]).toEqual({
      id: 'sys-title',
      afterId: null,
      parentId: 'b-cols',
      columnIndex: 0,
    });
  });

  it('emits move when an existing block is dropped', () => {
    const wrapper = mountCanvas();
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.onDrop(
      { dataTransfer: { getData: () => 'sys-title' } },
      'sys-price'
    );
    expect(wrapper.emitted('move')[0][0]).toEqual({
      id: 'sys-title',
      afterId: 'sys-price',
    });
  });

  function stubBlockRects(wrapper, height = 80, startY = 100) {
    const shells = wrapper.findAll('[data-block-id]');
    shells.forEach((shell, index) => {
      const top = startY + index * height;
      shell.element.getBoundingClientRect = () => ({
        top,
        bottom: top + height,
        left: 120,
        right: 520,
        width: 400,
        height,
      });
    });
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      top: startY,
      bottom: startY + shells.length * height,
      left: 100,
      right: 540,
      width: 440,
      height: shells.length * height,
    });
  }

  it('drops at the nearest gap instead of a stale hover target', () => {
    const wrapper = mountCanvas();
    stubBlockRects(wrapper);
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.activeAfterId = null;
    wrapper.vm.onCanvasDropEvent({
      clientX: 300,
      clientY: 430,
      dataTransfer: { getData: () => 'sys-title' },
    });
    expect(wrapper.emitted('move')[0][0]).toEqual({
      id: 'sys-title',
      afterId: 'sys-remaining',
      parentId: 'sys-checkout-card',
    });
  });

  it('completes a move on dragend when drop never fired', () => {
    const wrapper = mountCanvas();
    stubBlockRects(wrapper);
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.lastDropPoint = { x: 300, y: 430 };
    wrapper.vm.onBlockDragEnd();
    expect(wrapper.emitted('move')[0][0]).toEqual({
      id: 'sys-title',
      afterId: 'sys-remaining',
      parentId: 'sys-checkout-card',
    });
  });

  it('saves inline text when Escape is pressed', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-heading').trigger('click');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = 'Saved';
    await editor.trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: 'Saved',
    });
  });

  it('hides the original block while it is being dragged', async () => {
    const wrapper = mountCanvas();
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.hideDragSource = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.row-dragging').exists()).toBe(true);
    expect(wrapper.find('.row-dragging .name').exists()).toBe(true);
  });

  it('does not delete a custom component when it is dropped off the form', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-img',
      type: 'image',
      locked: false,
      props: { src: 'https://example.com/a.png' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.vm.draggingBlockId = 'b-img';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: -20, clientY: -20 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('does not delete a custom component released over the form', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    const card = wrapper.find('.canvas-card').element;
    card.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      right: 400,
      bottom: 400,
      width: 400,
      height: 400,
    });
    wrapper.vm.draggingBlockId = 'b-text';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: 40, clientY: 40 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('keeps a custom component dropped within 50px of the form', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.draggingBlockId = 'b-text';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: 60, clientY: 200 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('places a custom component dropped in the side padding onto the form', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.draggingBlockId = 'b-text';
    wrapper.vm.onBackgroundDrop({
      target: { closest: () => null },
      clientX: 60,
      clientY: 200,
    });
    expect(wrapper.emitted('remove-block')).toBeFalsy();
    expect(wrapper.emitted('move')[0][0].id).toBe('b-text');
  });

  it('does not delete a custom component dropped more than 50px from the form', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      right: 500,
      bottom: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.draggingBlockId = 'b-text';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: 40, clientY: 200 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('does not delete a custom component dropped on the page background', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.vm.draggingBlockId = 'b-text';
    wrapper.vm.onBackgroundDrop({
      target: { closest: () => null },
    });
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('does not delete original form fields when they are dropped off the form', async () => {
    const wrapper = mountCanvas();
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: -20, clientY: -20 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('emits remove-block when the component x button is clicked', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-text' });
    const remove = wrapper.find('.block-remove');
    await remove.trigger('pointerdown');
    await remove.trigger('click');
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-text');
  });

  function deleteKeyEvent(key, target) {
    return {
      key,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      target: target || { closest: () => null, nodeType: 1, tagName: 'DIV' },
      preventDefault: jest.fn(),
    };
  }

  it('removes a selected custom component with Backspace or Delete', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-img',
      type: 'image',
      locked: false,
      props: { src: 'https://example.com/a.png' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-img' });
    const backspace = deleteKeyEvent('Backspace');
    wrapper.vm.onDeleteShortcut(backspace);
    expect(backspace.preventDefault).toHaveBeenCalled();
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-img');

    const wrapper2 = mountCanvas({ layout, selectedBlockId: 'b-img' });
    wrapper2.vm.onDeleteShortcut(deleteKeyEvent('Delete'));
    expect(wrapper2.emitted('remove-block')[0][0]).toBe('b-img');
  });

  it('does not remove a heading or text block while typing in it', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-h' });
    wrapper.vm.editingBlockId = 'b-h';
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Backspace'));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('removes a selected heading when it is not being edited', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-h' });
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Delete'));
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-h');
  });

  it('does not remove a selected card when Enter is pressed', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-checkout-card' });
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Enter'));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('does not remove a component while a form field is focused', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-img',
      type: 'image',
      locked: false,
      props: { src: 'https://example.com/a.png' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-img' });
    const input = { nodeType: 1, tagName: 'INPUT', closest: () => input };
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Backspace', input));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('does not remove original form fields with Backspace', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Backspace'));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
  });

  it('only shows the remove button on the selected component', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout });
    expect(wrapper.find('.block-remove').exists()).toBe(false);
  });

  it('does not show a remove button on original form fields', () => {
    const wrapper = mountCanvas();
    expect(wrapper.find('.block-remove').exists()).toBe(false);
  });

  it('shows a remove button on the selected checkout card', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-checkout-card' });
    expect(wrapper.find('.canvas-card .block-remove').exists()).toBe(true);
  });

  it('emits remove-block for the selected page section', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-page-section' });
    expect(wrapper.find('.page-item-remove').exists()).toBe(true);
  });

  it('deselects when the page background is clicked', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    wrapper.vm.onBackgroundClick({
      target: { closest: () => null },
    });
    expect(wrapper.emitted('select')[0][0]).toBeNull();
  });

  it('does not deselect when the form is clicked', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    wrapper.vm.onBackgroundClick({
      target: { closest: (selector) => (selector === '.canvas-card' ? {} : null) },
    });
    expect(wrapper.emitted('select')).toBeFalsy();
  });

  it('treats a drop on the column divider as a drop into the nearest column', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-cols',
      type: 'columns',
      locked: false,
      props: { count: 2, gap: 16, dividerColor: '#D9E7F0', dividerThickness: 1 },
      columns: [[], []],
    });
    const wrapper = mountCanvas({ layout, draggingType: 'text' });
    const grid = wrapper.find('.columns-grid').element;
    grid.querySelectorAll = () => {
      const cell = document.createElement('div');
      cell.setAttribute('data-parent-id', 'b-cols');
      cell.setAttribute('data-column-index', '0');
      cell.getBoundingClientRect = () => ({
        left: 0,
        right: 100,
        top: 0,
        bottom: 40,
      });
      return [cell];
    };
    const event = {
      target: { closest: (selector) => (selector === '.columns-grid' ? grid : null) },
      clientX: 50,
      clientY: 10,
      stopPropagation: jest.fn(),
      dataTransfer: { getData: () => 'text' },
    };
    wrapper.vm.onColumnsGridDrop(event);
    expect(wrapper.emitted('drop')[0][0]).toEqual({
      afterId: null,
      type: 'text',
      parentId: 'b-cols',
      columnIndex: 0,
    });
  });

  it('emits update-setting after title copy is edited inline', async () => {
    const wrapper = mountCanvas();
    await wrapper.find('.name').trigger('click');
    expect(wrapper.vm.editingSettingKey).toBe('name');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerHTML = 'Fall Camp';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'name',
      value: 'Fall Camp',
    });
  });

  it('shows email and phone placeholders in the help footer', () => {
    const wrapper = mountCanvas();
    expect(wrapper.text()).toContain('Add email');
    expect(wrapper.text()).toContain('Add phone');
  });

  it('emits update-setting after email is edited in the footer', async () => {
    const wrapper = mountCanvas();
    await wrapper.find('.contact-value').trigger('click');
    expect(wrapper.vm.editingSettingKey).toBe('email');
    await wrapper.vm.$nextTick();
    const editor = wrapper.find('[data-inline-editor]');
    editor.element.innerText = 'help@example.com';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'email',
      value: 'help@example.com',
    });
  });

  it('does not reselect buy now text when space is pressed while editing', async () => {
    const wrapper = mountCanvas();
    await wrapper.find('.cta').trigger('click');
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.editingSettingKey).toBe('button_text');
    const focusSpy = jest.spyOn(wrapper.vm, 'focusInlineEditor');
    const editor = wrapper.find('[data-inline-editor]');
    await editor.trigger('keydown', { key: ' ' });
    await wrapper.find('.cta').trigger('click');
    expect(focusSpy).not.toHaveBeenCalled();
    expect(wrapper.vm.editingSettingKey).toBe('button_text');
    expect(wrapper.emitted('update-setting')).toBeFalsy();
  });

  it('does not reselect custom button text when space is pressed while editing', async () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-btn',
      type: 'button',
      locked: false,
      props: { text: 'Click here' },
    });
    const wrapper = mountCanvas({ layout });
    await wrapper.find('.custom-button').trigger('click');
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.editingBlockId).toBe('b-btn');
    const focusSpy = jest.spyOn(wrapper.vm, 'focusInlineEditor');
    const editor = wrapper.find('[data-inline-editor]');
    await editor.trigger('keydown', { key: ' ' });
    await wrapper.find('.custom-button').trigger('click');
    expect(focusSpy).not.toHaveBeenCalled();
    expect(wrapper.vm.editingBlockId).toBe('b-btn');
    expect(wrapper.emitted('update-text')).toBeFalsy();
  });

  it('shows the top drop slot when dragging anywhere above the form', async () => {
    const wrapper = mountCanvas();
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      top: 86,
      left: 100,
      right: 700,
      bottom: 500,
      width: 600,
      height: 414,
    });
    wrapper.vm.draggingBlockId = 'sys-checkout';
    wrapper.vm.onBackgroundDragOver({
      clientX: 400,
      clientY: 20,
      target: { closest: () => null },
    });
    expect(wrapper.vm.activeAfterId).toBe(null);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.insert-gap.open').exists()).toBe(true);
    expect(wrapper.find('.insert-ghost').text()).toContain('Buy now');
    expect(wrapper.find('.insert-ghost').text()).toContain('Need help?');
  });

  it('shows the bottom drop slot when dragging anywhere below the form', async () => {
    const wrapper = mountCanvas({ draggingType: 'heading' });
    wrapper.find('.canvas-card').element.getBoundingClientRect = () => ({
      top: 86,
      left: 100,
      right: 700,
      bottom: 500,
      width: 600,
      height: 414,
    });
    wrapper.vm.onBackgroundDragOver({
      clientX: 400,
      clientY: 640,
      target: { closest: () => null },
    });
    expect(wrapper.vm.activeAfterId).toBe('sys-remaining');
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.insert-ghost').text()).toContain('Heading');
  });

  it('shows a drop preview at the bottom of the form', async () => {
    const wrapper = mountCanvas({ draggingType: 'heading' });
    wrapper.vm.activeAfterId = wrapper.vm.trailingGapId;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.insert-ghost').text()).toContain('Heading');
  });

  it('uses the dragged block copy as the pointer label', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Welcome to camp' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.vm.draggingBlockId = 'b-h';
    expect(wrapper.vm.isDragPreviewActive).toBe(true);
    expect(wrapper.vm.dragPreviewLabel).toBe('Welcome to camp');
  });

  it('strips html tags from the dragged block pointer label', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: '<b>Welcome</b> <i>to camp</i>' },
    });
    const wrapper = mountCanvas({ layout });
    wrapper.vm.draggingBlockId = 'b-h';
    expect(wrapper.vm.dragPreviewLabel).toBe('Welcome to camp');
  });

  it('highlights bold from stored html when a heading is selected', () => {
    const layout = createDefaultLayout();
    insertCheckoutChild(layout, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: '<b>Welcome</b>' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-h' });
    wrapper.vm.syncActiveFormats();
    expect(wrapper.vm.activeFormats).toEqual({
      bold: true,
      italic: false,
      underline: false,
      strikeThrough: false,
    });
    const emitted = wrapper.emitted('format-state');
    expect(emitted[emitted.length - 1][0]).toEqual({
      bold: true,
      italic: false,
      underline: false,
      strikeThrough: false,
    });
  });

  it('places a palette card from dataTransfer after the drag type is cleared', () => {
    const wrapper = mountCanvas();
    wrapper.vm.onCanvasDropEvent({
      clientX: 400,
      clientY: 250,
      dataTransfer: { getData: () => 'card' },
    });
    expect(wrapper.emitted('drop')[0][0]).toMatchObject({
      type: 'card',
    });
  });

  it('places an armed card when an inner gap is clicked', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    wrapper.vm.onDropZoneClick('sys-title', 'sys-checkout-card', {
      clientX: 400,
      clientY: 250,
    });
    expect(wrapper.emitted('drop')[0][0].type).toBe('card');
  });

  it('labels a new palette drag with the component name', () => {
    const wrapper = mountCanvas({ draggingType: 'button' });
    expect(wrapper.vm.dragPreviewLabel).toBe('Button');
  });

  it('starts an inner block drag instead of the wrapping card', () => {
    const wrapper = mountCanvas();
    const event = {
      preventDefault: jest.fn(),
      dataTransfer: {
        effectAllowed: '',
        setData: jest.fn(),
        setDragImage: jest.fn(),
      },
    };
    wrapper.vm.onBlockDragStart(event, checkoutChild(wrapper.vm.layout, 0));
    expect(wrapper.vm.draggingBlockId).toBe('sys-title');
    expect(event.dataTransfer.setData).toHaveBeenCalledWith(
      'text/plain',
      'sys-title'
    );
  });

  it('uses copy dropEffect for palette drags so the cursor is not blocked', () => {
    const wrapper = mountCanvas({ draggingType: 'heading' });
    const dataTransfer = { effectAllowed: 'copy', dropEffect: 'none' };
    wrapper.vm.setDropEffect({ dataTransfer });
    expect(dataTransfer.dropEffect).toBe('copy');
    dataTransfer.effectAllowed = 'copyMove';
    dataTransfer.dropEffect = 'none';
    wrapper.vm.setDropEffect({ dataTransfer });
    expect(dataTransfer.dropEffect).toBe('copy');
  });

  it('keeps a card drop inside a section instead of creating a page row', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    const item = wrapper.find('[data-page-block-id]').element;
    item.getBoundingClientRect = () => ({
      top: 100,
      bottom: 400,
      left: 100,
      right: 700,
      width: 600,
      height: 300,
    });
    wrapper.vm.pageItemAtPoint = () => item;
    wrapper.vm.cardAtPoint = () => null;
    const target = wrapper.vm.resolveDropTarget(120, 250, 'card');
    expect(target.parentId).toBe('sys-page-section');
    expect(target.side).toBe('after');
    expect(target.neighborId).toBeTruthy();
  });

  it('treats the top of a card as stack-above, including the left edge', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    const rect = {
      top: 100,
      bottom: 500,
      left: 100,
      right: 500,
      width: 400,
      height: 400,
    };
    expect(wrapper.vm.cardDropSide(rect, 120, 140)).toBe('before');
    expect(wrapper.vm.cardDropSide(rect, 480, 140)).toBe('before');
    expect(wrapper.vm.cardDropSide(rect, 120, 480)).toBe('after');
    expect(wrapper.vm.cardDropSide(rect, 300, 300)).toBe('after');
    expect(wrapper.vm.cardDropSide(rect, 120, 300)).toBe('left');
    expect(wrapper.vm.cardDropSide(rect, 480, 300)).toBe('right');
  });

  it('stacks a card above when hovering the top of another card', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    const cardEl = wrapper.find('[data-card-id]').element;
    cardEl.getBoundingClientRect = () => ({
      top: 100,
      bottom: 500,
      left: 100,
      right: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.cardAtPoint = () => cardEl;
    const target = wrapper.vm.resolveDropTarget(120, 140, 'card');
    expect(target.side).toBe('before');
    expect(target.parentId).toBe('sys-page-section');
    expect(target.neighborId).toBe('sys-checkout-card');
  });

  it('stacks a card below when hovering the middle of another card', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    const cardEl = wrapper.find('[data-card-id]').element;
    cardEl.getBoundingClientRect = () => ({
      top: 100,
      bottom: 500,
      left: 100,
      right: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.cardAtPoint = () => cardEl;
    const target = wrapper.vm.resolveDropTarget(300, 300, 'card');
    expect(target.side).toBe('after');
    expect(target.parentId).toBe('sys-page-section');
    expect(target.neighborId).toBe('sys-checkout-card');
  });

  it('does not open inner insert gaps while placing a card', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    expect(wrapper.vm.isGapOpen(null, 'sys-checkout-card')).toBe(false);
  });

  it('resolves a left-half drop beside the page section', () => {
    const wrapper = mountCanvas({ armedType: 'section' });
    const item = wrapper.find('[data-page-block-id]').element;
    item.getBoundingClientRect = () => ({
      top: 100,
      bottom: 400,
      left: 100,
      right: 700,
      width: 600,
      height: 300,
    });
    wrapper.vm.onCanvasDropEvent({
      clientX: 250,
      clientY: 250,
      dataTransfer: { getData: () => 'section' },
    });
    expect(wrapper.emitted('drop')[0][0]).toMatchObject({
      type: 'section',
      side: 'left',
      neighborId: 'sys-page-section',
    });
  });

  it('resolves a right-half drop beside the page section', () => {
    const wrapper = mountCanvas({ armedType: 'section' });
    const item = wrapper.find('[data-page-block-id]').element;
    item.getBoundingClientRect = () => ({
      top: 100,
      bottom: 400,
      left: 100,
      right: 700,
      width: 600,
      height: 300,
    });
    wrapper.vm.pageItemAtPoint = () => item;
    wrapper.vm.cardAtPoint = () => null;
    wrapper.vm.onCanvasDropEvent({
      clientX: 550,
      clientY: 250,
      dataTransfer: { getData: () => 'section' },
    });
    expect(wrapper.emitted('drop')[0][0]).toMatchObject({
      type: 'section',
      side: 'right',
      neighborId: 'sys-page-section',
    });
  });

  it('resolves a top-band drop as a new row above the section', () => {
    const wrapper = mountCanvas({ armedType: 'section' });
    const item = wrapper.find('[data-page-block-id]').element;
    item.getBoundingClientRect = () => ({
      top: 100,
      bottom: 400,
      left: 100,
      right: 700,
      width: 600,
      height: 300,
    });
    wrapper.vm.pageItemAtPoint = () => item;
    wrapper.vm.cardAtPoint = () => null;
    wrapper.vm.onCanvasDropEvent({
      clientX: 400,
      clientY: 130,
      dataTransfer: { getData: () => 'section' },
    });
    expect(wrapper.emitted('drop')[0][0]).toMatchObject({
      type: 'section',
      side: 'before',
      neighborId: 'sys-page-section',
    });
  });

  it('treats the outer width as a side even near the top of the section', () => {
    const wrapper = mountCanvas({ armedType: 'section' });
    const rect = {
      top: 100,
      bottom: 400,
      left: 100,
      right: 700,
      width: 600,
      height: 300,
    };
    expect(wrapper.vm.sectionDropSide(rect, 160, 120)).toBe('left');
    expect(wrapper.vm.sectionDropSide(rect, 640, 120)).toBe('right');
    expect(wrapper.vm.sectionDropSide(rect, 400, 120)).toBe('before');
    expect(wrapper.vm.sectionDropSide(rect, 400, 380)).toBe('after');
  });

  it('remaps a side drop on a full pair to a new row above or below', () => {
    const layout = createDefaultLayout();
    const checkout = findCheckoutCard(layout);
    layout.blocks = [
      {
        id: 'sec-left',
        type: 'section',
        props: { width: 50, minHeight: 400 },
        children: [checkout],
      },
      {
        id: 'sec-right',
        type: 'section',
        props: { width: 50, minHeight: 400 },
        children: [],
      },
    ];
    const wrapper = mountCanvas({ layout, armedType: 'section' });
    const item = wrapper.find('[data-page-block-id="sec-left"]').element;
    item.getBoundingClientRect = () => ({
      top: 100,
      bottom: 400,
      left: 100,
      right: 400,
      width: 300,
      height: 300,
    });
    wrapper.vm.pageItemAtPoint = () => item;
    wrapper.vm.cardAtPoint = () => null;
    const below = wrapper.vm.resolveDropTarget(150, 260, 'section');
    expect(below).toMatchObject({
      side: 'after',
      neighborId: 'sec-left',
    });
    expect(below.blocked).toBeUndefined();
    const above = wrapper.vm.resolveDropTarget(150, 230, 'section');
    expect(above).toMatchObject({
      side: 'before',
      neighborId: 'sec-left',
    });
    wrapper.vm.applyDropTarget(below);
    expect(wrapper.vm.isPageItemDropSide('sec-left', 'left')).toBe(false);
    expect(wrapper.vm.isPageItemDropSide('sec-left', 'right')).toBe(false);
    expect(wrapper.vm.isPageItemDropSide('sec-left', 'after')).toBe(true);
  });

  it('shows card resize handles on all four edges and a splitter only on a shared row', () => {
    const selected = mountCanvas({ selectedBlockId: 'sys-checkout-card' });
    expect(selected.find('[aria-label="Resize card width"]').exists()).toBe(true);
    expect(selected.find('[aria-label="Resize card width from left"]').exists()).toBe(
      true
    );
    expect(selected.find('[aria-label="Resize card height"]').exists()).toBe(true);
    expect(selected.find('[aria-label="Resize card height from top"]').exists()).toBe(
      true
    );
    expect(selected.find('[aria-label="Resize card diagonally"]').exists()).toBe(
      true
    );
    expect(selected.find('.section-splitter').exists()).toBe(false);

    const titleSelected = mountCanvas({ selectedBlockId: 'sys-title' });
    expect(titleSelected.find('[aria-label="Resize text width"]').exists()).toBe(
      true
    );
    expect(
      titleSelected.find('[aria-label="Resize text width from left"]').exists()
    ).toBe(true);
    expect(titleSelected.find('[aria-label="Resize text height"]').exists()).toBe(
      true
    );
    expect(
      titleSelected.find('[aria-label="Resize text height from top"]').exists()
    ).toBe(true);
    expect(
      titleSelected.find('[aria-label="Resize text diagonally"]').exists()
    ).toBe(true);

    const layout = createDefaultLayout();
    const checkout = findCheckoutCard(layout);
    layout.blocks = [
      {
        id: 'sec-left',
        type: 'section',
        props: { width: 50 },
        children: [checkout],
      },
      {
        id: 'sec-right',
        type: 'section',
        props: { width: 50 },
        children: [],
      },
    ];
    const paired = mountCanvas({ layout });
    expect(paired.find('.section-splitter').exists()).toBe(true);
  });

  it('emits a min height while dragging the card bottom edge', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-checkout-card' });
    const handle = wrapper.find('[aria-label="Resize card height"]');
    const cardEl = wrapper.find('.canvas-card').element;
    const card = findCheckoutCard(wrapper.vm.layout);
    handle.element.closest = () => ({
      getBoundingClientRect: () => ({
        top: 100,
        bottom: 300,
        left: 40,
        right: 440,
        width: 400,
        height: 200,
      }),
      parentElement: {
        getBoundingClientRect: () => ({
          top: 0,
          bottom: 400,
          left: 0,
          right: 600,
          width: 600,
          height: 400,
        }),
      },
    });
    wrapper.vm.onCardHeightResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
      },
      card,
      'bottom'
    );
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 420 }));
    expect(wrapper.emitted('update-block-props')[0][0]).toEqual({
      id: 'sys-checkout-card',
      props: { minHeight: 80 },
    });
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('emits a min height while dragging the card top edge', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-checkout-card' });
    const handle = wrapper.find('[aria-label="Resize card height from top"]');
    const cardEl = wrapper.find('.canvas-card').element;
    const card = findCheckoutCard(wrapper.vm.layout);
    handle.element.closest = () => ({
      getBoundingClientRect: () => ({
        top: 100,
        bottom: 300,
        left: 40,
        right: 440,
        width: 400,
        height: 200,
      }),
      parentElement: {
        getBoundingClientRect: () => ({
          top: 0,
          bottom: 400,
          left: 0,
          right: 600,
          width: 600,
          height: 400,
        }),
      },
    });
    wrapper.vm.onCardHeightResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
      },
      card,
      'top'
    );
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 40 }));
    expect(wrapper.emitted('update-block-props')[0][0]).toEqual({
      id: 'sys-checkout-card',
      props: { minHeight: 65 },
    });
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('emits a section min height while dragging the section bottom edge', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-page-section' });
    const handle = wrapper.find('[aria-label="Resize section height"]');
    expect(handle.exists()).toBe(true);
    const sectionEl = wrapper.find('[data-page-block-id]').element;
    const cardEl = wrapper.find('.canvas-card').element;
    sectionEl.getBoundingClientRect = () => ({
      top: 100,
      bottom: 500,
      left: 0,
      right: 600,
      width: 600,
      height: 400,
    });
    cardEl.getBoundingClientRect = () => ({
      top: 124,
      bottom: 324,
      left: 40,
      right: 440,
      width: 400,
      height: 200,
    });
    handle.element.closest = () => sectionEl;
    wrapper.vm.onSectionHeightResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
        clientY: 500,
      },
      wrapper.vm.layout.blocks[0]
    );
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 620 }));
    expect(wrapper.emitted('resize-section-height')[0][0]).toEqual({
      sectionId: 'sys-page-section',
      height: 520,
    });
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 80 }));
    const events = wrapper.emitted('resize-section-height');
    expect(events[events.length - 1][0].height).toBe(
      wrapper.vm.sectionContentFloor(sectionEl)
    );
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('emits a width percent while dragging a text box edge', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    const handle = wrapper.find('[aria-label="Resize text width"]');
    expect(handle.exists()).toBe(true);
    handle.element.closest = () => ({
      getBoundingClientRect: () => ({
        top: 80,
        bottom: 120,
        left: 40,
        right: 440,
        width: 400,
        height: 40,
      }),
      parentElement: {
        getBoundingClientRect: () => ({
          left: 0,
          right: 400,
          width: 400,
        }),
      },
    });
    wrapper.vm.onContentResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
      },
      checkoutChild(wrapper.vm.layout),
      'right'
    );
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 240 }));
    expect(wrapper.emitted('update-block-props')[0][0]).toEqual({
      id: 'sys-title',
      props: { width: 50 },
    });
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('emits a pixel height while dragging a text box edge', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    const handle = wrapper.find('[aria-label="Resize text height"]');
    expect(handle.exists()).toBe(true);
    handle.element.closest = () => ({
      getBoundingClientRect: () => ({
        top: 80,
        bottom: 120,
        left: 40,
        right: 440,
        width: 400,
        height: 40,
      }),
      parentElement: {
        getBoundingClientRect: () => ({
          left: 0,
          right: 400,
          width: 400,
          height: 200,
        }),
      },
    });
    wrapper.vm.onContentResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
      },
      checkoutChild(wrapper.vm.layout),
      'bottom'
    );
    window.dispatchEvent(new MouseEvent('pointermove', { clientY: 160 }));
    expect(wrapper.emitted('update-block-props')[0][0]).toEqual({
      id: 'sys-title',
      props: { minHeight: 80 },
    });
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('emits width and height while dragging a text box corner', () => {
    const wrapper = mountCanvas({ selectedBlockId: 'sys-title' });
    const handle = wrapper.find('[aria-label="Resize text diagonally"]');
    expect(handle.exists()).toBe(true);
    handle.element.closest = () => ({
      getBoundingClientRect: () => ({
        top: 80,
        bottom: 120,
        left: 40,
        right: 440,
        width: 400,
        height: 40,
      }),
      parentElement: {
        getBoundingClientRect: () => ({
          left: 0,
          right: 400,
          width: 400,
        }),
      },
    });
    wrapper.vm.onContentResizeDown(
      {
        preventDefault() {},
        currentTarget: handle.element,
        pointerId: 1,
      },
      checkoutChild(wrapper.vm.layout),
      'se'
    );
    window.dispatchEvent(
      new MouseEvent('pointermove', { clientX: 240, clientY: 160 })
    );
    expect(wrapper.emitted('update-block-props')[0][0]).toEqual({
      id: 'sys-title',
      props: { minHeight: 80, width: 50 },
    });
    window.dispatchEvent(new MouseEvent('pointerup'));
  });

  it('shows resize handles on a selected image', () => {
    const image = createCustomBlock(CUSTOM_IMAGE);
    image.id = 'img-1';
    const wrapper = mountCanvas({
      layout: insertCheckoutChild(createDefaultLayout(), image),
      selectedBlockId: 'img-1',
    });
    expect(wrapper.find('[data-block-id="img-1"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Resize text width"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Resize text diagonally"]').exists()).toBe(
      true
    );
  });

  it('pins a content drop nearer the pin group than the last unpinned item', () => {
    const wrapper = mountCanvas({ draggingType: 'button' });
    stubCardSplitRects(wrapper);
    const pinned = wrapper.vm.resolveDropTarget(300, 480, 'button');
    expect(pinned.pinToBottom).toBe(true);
    expect(pinned.parentId).toBe('sys-checkout-card');
    expect(pinned.afterId).toBe('sys-remaining');
    wrapper.vm.applyDropTarget(pinned);
    expect(
      wrapper.vm.isGapOpen('sys-remaining', 'sys-checkout-card', { pin: true })
    ).toBe(true);
    expect(wrapper.vm.isGapOpen('sys-remaining', 'sys-checkout-card')).toBe(
      false
    );
  });

  it('opens the stack-end gap when leftover is nearer the last unpinned item', () => {
    const wrapper = mountCanvas({ draggingType: 'button' });
    stubCardSplitRects(wrapper);
    const target = wrapper.vm.resolveDropTarget(300, 200, 'button');
    expect(target.pinToBottom).toBeFalsy();
    expect(target.afterId).toBe('sys-remaining');
    wrapper.vm.applyDropTarget(target);
    expect(wrapper.vm.isGapOpen('sys-remaining', 'sys-checkout-card')).toBe(
      true
    );
    expect(
      wrapper.vm.isGapOpen('sys-remaining', 'sys-checkout-card', { pin: true })
    ).toBe(false);
  });

  it('opens the stack-end gap when dragging up off the pin group', () => {
    const wrapper = mountCanvas({ draggingType: 'button' });
    stubCardSplitRects(wrapper);
    expect(wrapper.vm.resolveDropTarget(300, 480, 'button').pinToBottom).toBe(
      true
    );
    const upward = wrapper.vm.resolveDropTarget(300, 200, 'button');
    expect(upward.pinToBottom).toBeFalsy();
    wrapper.vm.applyDropTarget(upward);
    expect(wrapper.vm.isGapOpen('sys-remaining', 'sys-checkout-card')).toBe(
      true
    );
  });

  it('pins an existing block dragged into the bottom band', () => {
    const button = {
      id: 'b-btn',
      type: 'button',
      locked: false,
      props: { text: 'Join' },
    };
    const wrapper = mountCanvas({
      layout: insertCheckoutChild(createDefaultLayout(), button, 4),
    });
    wrapper.vm.draggingBlockId = 'b-btn';
    stubCardSplitRects(wrapper);
    const target = wrapper.vm.resolveDropTarget(300, 480, 'button');
    expect(target.pinToBottom).toBe(true);
    expect(target.afterId).not.toBe('b-btn');
    wrapper.vm.emitResolvedDrop({ dataTransfer: { getData: () => 'b-btn' } }, target);
    expect(wrapper.emitted('move')[0][0]).toEqual(
      expect.objectContaining({
        id: 'b-btn',
        pinToBottom: true,
        parentId: 'sys-checkout-card',
      })
    );
  });

  it('keeps pinToBottom when dropping between pinned buttons', () => {
    const first = createCustomBlock(CUSTOM_BUTTON);
    first.id = 'pin-a';
    first.props.pinToBottom = true;
    const second = createCustomBlock(CUSTOM_BUTTON);
    second.id = 'pin-b';
    second.props.pinToBottom = true;
    const layout = createDefaultLayout();
    const card = findCheckoutCard(layout);
    const checkout = card.children.pop();
    card.children.push(first, second, checkout);
    const wrapper = mountCanvas({ layout, draggingType: 'button' });
    stubCardSplitRects(wrapper, { pinTop: 360 });
    const target = wrapper.vm.resolveDropTarget(300, 400, 'button');
    expect(target.pinToBottom).toBe(true);
    expect(target.afterId).toBe('pin-a');
  });

  it('does not pin cards dropped on the bottom of another card', () => {
    const wrapper = mountCanvas({ armedType: 'card' });
    const cardEl = wrapper.find('[data-card-id]').element;
    cardEl.getBoundingClientRect = () => ({
      top: 100,
      bottom: 500,
      left: 100,
      right: 500,
      width: 400,
      height: 400,
    });
    wrapper.vm.cardAtPoint = () => cardEl;
    const target = wrapper.vm.resolveDropTarget(300, 480, 'card');
    expect(target.pinToBottom).toBeFalsy();
  });

  it('targets the lower card when dropping in the bottom stacked section', () => {
    const lowerCard = createCustomBlock(CUSTOM_CARD);
    lowerCard.id = 'lower-card';
    const lowerSection = createCustomBlock(CUSTOM_SECTION);
    lowerSection.id = 'lower-section';
    lowerSection.children = [lowerCard];
    const layout = insertPageSectionInNewRow(
      createDefaultLayout(),
      PAGE_SECTION_ID,
      'after',
      lowerSection
    );
    const wrapper = mountCanvas({ layout, draggingType: 'button' });
    const topCard = wrapper.find('[data-card-id="sys-checkout-card"]').element;
    const bottomCard = wrapper.find('[data-card-id="lower-card"]').element;
    const topSection = wrapper.find('[data-page-block-id="sys-page-section"]').element;
    const bottomSection = wrapper.find('[data-page-block-id="lower-section"]').element;
    topSection.getBoundingClientRect = () => ({
      top: 80,
      bottom: 360,
      left: 40,
      right: 760,
      width: 720,
      height: 280,
    });
    bottomSection.getBoundingClientRect = () => ({
      top: 380,
      bottom: 700,
      left: 40,
      right: 760,
      width: 720,
      height: 320,
    });
    topCard.getBoundingClientRect = () => ({
      top: 120,
      bottom: 300,
      left: 120,
      right: 520,
      width: 400,
      height: 180,
    });
    bottomCard.getBoundingClientRect = () => ({
      top: 430,
      bottom: 560,
      left: 120,
      right: 520,
      width: 400,
      height: 130,
    });
    const target = wrapper.vm.resolveDropTarget(300, 640, 'button');
    expect(target.parentId).toBe('lower-card');
    expect(target.pinToBottom).toBe(true);
    wrapper.vm.applyDropTarget(target);
    expect(wrapper.vm.isCardPinDrop('lower-card')).toBe(true);
    expect(wrapper.vm.isCardPinDrop('sys-checkout-card')).toBe(false);
    expect(wrapper.find('.canvas-card.drop-pin').exists()).toBe(false);
    expect(wrapper.find('.canvas-section.drop-pin').exists()).toBe(false);
    expect(
      wrapper.vm.isGapOpen(null, 'lower-card', { pin: true })
    ).toBe(true);
  });
});
