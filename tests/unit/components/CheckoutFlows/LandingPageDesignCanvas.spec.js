import { shallowMount } from '@vue/test-utils';
import LandingPageDesignCanvas from '@/components/CheckoutFlows/LandingPageDesignCanvas.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { createDefaultLayout } from '@/utils/landingPageLayout';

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
  });

  it('applies the page font to existing components', () => {
    const wrapper = mountCanvas({
      chrome: { 'key-page-font-family': 'Open Sans' },
    });
    expect(wrapper.vm.pageFontLabel).toBe('Open Sans');
    expect(wrapper.vm.pageFontCss).toContain('Open Sans');
    expect(wrapper.vm.textStyle(wrapper.vm.layout.blocks[0], { fontSize: 18 }).fontFamily).toContain(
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
      wrapper.vm.textStyle(wrapper.vm.layout.blocks[0], { fontSize: 18 }).fontFamily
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
    expect(wrapper.vm.resolvedFontFamily(layout.blocks[0])).toBe('Roboto');
    expect(wrapper.vm.resolvedFontFamily(layout.blocks[1])).toBe('Avenir');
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    expect(wrapper.vm.blockAlign(wrapper.vm.layout.blocks[0])).toBe('center');
    expect(wrapper.vm.alignStyle(wrapper.vm.layout.blocks[0])).toEqual(
      expect.objectContaining({
        textAlign: 'center',
        marginBottom: '8px',
      })
    );
    expect(wrapper.vm.alignStyle(wrapper.vm.layout.blocks[0]).paddingTop).toBeUndefined();
  });

  it('applies custom margin on the row and padding inside a button', () => {
    const wrapper = mountCanvas();
    const title = {
      ...wrapper.vm.layout.blocks[0],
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
      })
    );
    const checkout = wrapper.vm.layout.blocks.find(
      (block) => block.type === 'system.checkoutPackage'
    );
    expect(wrapper.vm.checkoutButtonStyle(checkout)).toEqual(
      expect.objectContaining({
        paddingTop: '12px',
        paddingRight: '20px',
      })
    );
    expect(wrapper.vm.alignStyle(checkout).paddingTop).toBeUndefined();
  });

  it('renders a 2-column grid that can open a column drop gap', async () => {
    const layout = createDefaultLayout();
    layout.blocks.splice(1, 0, {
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
    expect(wrapper.vm.columnsGridStyle(wrapper.vm.layout.blocks[1])).toEqual(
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
    layout.blocks.splice(1, 0, {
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
    });
  });

  it('saves inline text when Escape is pressed', async () => {
    const layout = createDefaultLayout();
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
      id: 'b-text',
      type: 'text',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-text' });
    await wrapper.find('.block-remove').trigger('click');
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
      id: 'b-h',
      type: 'heading',
      locked: false,
      props: { text: 'Hello' },
    });
    const wrapper = mountCanvas({ layout, selectedBlockId: 'b-h' });
    wrapper.vm.onDeleteShortcut(deleteKeyEvent('Delete'));
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-h');
  });

  it('does not remove a component while a form field is focused', () => {
    const layout = createDefaultLayout();
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    expect(wrapper.vm.activeAfterId).toBe(wrapper.vm.trailingGapId);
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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
    layout.blocks.splice(1, 0, {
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

  it('labels a new palette drag with the component name', () => {
    const wrapper = mountCanvas({ draggingType: 'button' });
    expect(wrapper.vm.dragPreviewLabel).toBe('Button');
  });
});
