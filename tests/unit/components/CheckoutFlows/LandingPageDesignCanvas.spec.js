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
  return shallowMount(LandingPageDesignCanvas, {
    props: {
      layout: createDefaultLayout(),
      checkoutflow,
      chrome: {},
      ...props,
    },
    ...createDefaultMocks(),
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
    editor.element.innerText = 'Updated';
    await editor.trigger('blur');
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: 'Updated',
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
        paddingTop: '0px',
      })
    );
  });

  it('applies custom margin and padding from block props', () => {
    const wrapper = mountCanvas();
    const title = {
      ...wrapper.vm.layout.blocks[0],
      props: { align: 'center', marginBottom: 32, paddingLeft: 12 },
    };
    expect(wrapper.vm.alignStyle(title)).toEqual(
      expect.objectContaining({
        marginBottom: '32px',
        paddingLeft: '12px',
      })
    );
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
    editor.element.innerText = 'Saved';
    await editor.trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update-text')[0][0]).toEqual({
      id: 'b-h',
      text: 'Saved',
    });
  });

  it('collapses the original block while it is being dragged', async () => {
    const wrapper = mountCanvas();
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.hideDragSource = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.row-dragging').exists()).toBe(true);
    expect(wrapper.find('.row-dragging .name').exists()).toBe(true);
  });

  it('emits remove-block when a custom component is dropped off the form', async () => {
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
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-img');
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

  it('deletes a custom component dropped on the page background', () => {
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
    expect(wrapper.emitted('remove-block')[0][0]).toBe('b-text');
  });

  it('does not delete original form fields when they are dropped off the form', async () => {
    const wrapper = mountCanvas();
    wrapper.vm.draggingBlockId = 'sys-title';
    wrapper.vm.droppedOnCanvas = false;
    wrapper.vm.onBlockDragEnd({ clientX: -20, clientY: -20 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.emitted('remove-block')).toBeFalsy();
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
    editor.element.innerText = 'Fall Camp';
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
});
