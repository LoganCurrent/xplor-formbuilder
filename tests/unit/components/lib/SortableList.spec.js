import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import SortableList from '@/components/lib/SortableList.vue';

const mockDestroy = jest.fn();
let createOptionsCapture = null;

jest.mock('sortablejs', () => ({
  create: jest.fn((el, options) => {
    createOptionsCapture = options;
    return { destroy: mockDestroy };
  }),
}));

describe('SortableList.vue', () => {
  const defaultList = [
    { id: 1, name: 'A' },
    { id: 2, name: 'B' },
    { id: 3, name: 'C' },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    createOptionsCapture = null;
  });

  describe('rendering', () => {
    it('renders root as div by default', () => {
      const wrapper = mount(SortableList, {
        propsData: { list: defaultList },
        slots: { default: '<span class="slot-content">items</span>' },
      });
      expect(wrapper.element.tagName).toBe('DIV');
      expect(wrapper.find('.slot-content').exists()).toBe(true);
      expect(wrapper.find('.slot-content').text()).toBe('items');
      wrapper.unmount();
    });

    it('renders root with custom tag prop', () => {
      const wrapper = mount(SortableList, {
        propsData: { list: defaultList, tag: 'ul' },
        slots: { default: '<li>one</li>' },
      });
      expect(wrapper.element.tagName).toBe('UL');
      wrapper.unmount();
    });

    it('forwards attrs to root element', () => {
      const wrapper = mount(SortableList, {
        propsData: { list: defaultList },
        attrs: {
          class: 'viewgroups',
          'data-testid': 'sortable-list',
        },
        slots: { default: '<span>content</span>' },
      });
      expect(wrapper.attributes('class')).toBe('viewgroups');
      expect(wrapper.attributes('data-testid')).toBe('sortable-list');
      wrapper.unmount();
    });
  });

  describe('Sortable.create', () => {
    it('calls Sortable.create when list is provided and not disabled', async () => {
      const Sortable = require('sortablejs');
      mount(SortableList, {
        propsData: { list: defaultList },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      expect(Sortable.create).toHaveBeenCalledTimes(1);
      expect(createOptionsCapture).toBeDefined();
      expect(createOptionsCapture.animation).toBe(150);
    });

    it('does not call Sortable.create when disabled is true', async () => {
      const Sortable = require('sortablejs');
      mount(SortableList, {
        propsData: { list: defaultList, disabled: true },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      expect(Sortable.create).not.toHaveBeenCalled();
    });

    it('passes merged options to Sortable.create', async () => {
      mount(SortableList, {
        propsData: {
          list: defaultList,
          options: {
            animation: 200,
            ghostClass: 'drag-ghost',
            direction: 'horizontal',
          },
        },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      expect(createOptionsCapture.animation).toBe(200);
      expect(createOptionsCapture.ghostClass).toBe('drag-ghost');
      expect(createOptionsCapture.direction).toBe('horizontal');
      expect(typeof createOptionsCapture.onEnd).toBe('function');
    });
  });

  describe('emit on drag end', () => {
    it('emits input, update:modelValue and end with reordered list when onEnd(evt) is called', async () => {
      const wrapper = mount(SortableList, {
        propsData: { list: [...defaultList] },
        slots: { default: '<span class="slot-items">items</span>' },
      });
      await flushPromises();
      expect(createOptionsCapture).toBeDefined();

      // Simulate drag: move index 0 to index 2
      createOptionsCapture.onEnd({
        oldIndex: 0,
        newIndex: 2,
        item: {},
        from: {},
        to: {},
      });

      expect(wrapper.emitted('input')).toBeTruthy();
      expect(wrapper.emitted('input')[0][0]).toEqual([
        { id: 2, name: 'B' },
        { id: 3, name: 'C' },
        { id: 1, name: 'A' },
      ]);
      expect(wrapper.emitted('update:modelValue')).toBeTruthy();
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(
        wrapper.emitted('input')[0][0]
      );
      expect(wrapper.emitted('end')).toBeTruthy();
      expect(wrapper.emitted('end')[0][0]).toMatchObject({
        oldIndex: 0,
        newIndex: 2,
      });
      wrapper.unmount();
    });

    it('does not emit input or update:modelValue when oldIndex === newIndex', async () => {
      const wrapper = mount(SortableList, {
        propsData: { list: [...defaultList] },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      createOptionsCapture.onEnd({
        oldIndex: 1,
        newIndex: 1,
        item: {},
        from: {},
        to: {},
      });
      expect(wrapper.emitted('input')).toBeFalsy();
      expect(wrapper.emitted('update:modelValue')).toBeFalsy();
      expect(wrapper.emitted('end')).toBeFalsy();
      wrapper.unmount();
    });

    it('calls options.onEnd from props when provided', async () => {
      const customOnEnd = jest.fn();
      const wrapper = mount(SortableList, {
        propsData: {
          list: [...defaultList],
          options: { onEnd: customOnEnd },
        },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      const evt = { oldIndex: 0, newIndex: 1, item: {}, from: {}, to: {} };
      createOptionsCapture.onEnd(evt);
      expect(customOnEnd).toHaveBeenCalledWith(evt);
      wrapper.unmount();
    });

    it('reverts DOM to original order on backward drag so Vue can reconcile without flicker', async () => {
      const list = [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
        { id: 3, name: 'C' },
      ];
      const slotContent = [
        '<div class="sortable-item" data-original-index="0">A</div>',
        '<div class="sortable-item" data-original-index="1">B</div>',
        '<div class="sortable-item" data-original-index="2">C</div>',
      ].join('');
      const wrapper = mount(SortableList, {
        propsData: { list: [...list] },
        slots: { default: slotContent },
      });
      await flushPromises();
      const container = wrapper.element;
      expect(container.children.length).toBe(3);

      const getOrder = () =>
        Array.from(container.children).map((el) =>
          el.getAttribute('data-original-index')
        );

      expect(getOrder()).toEqual(['0', '1', '2']);

      const itemToMove = container.children[2];
      container.insertBefore(itemToMove, container.children[0]);
      expect(getOrder()).toEqual(['2', '0', '1']);

      createOptionsCapture.onEnd({
        from: container,
        item: itemToMove,
        oldIndex: 2,
        newIndex: 0,
        to: container,
      });

      expect(getOrder()).toEqual(['0', '1', '2']);
      wrapper.unmount();
    });
  });

  describe('bound list source', () => {
    it('uses list prop when provided', async () => {
      const list = [{ id: 1 }, { id: 2 }];
      const wrapper = mount(SortableList, {
        propsData: { list },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      createOptionsCapture.onEnd({
        oldIndex: 0,
        newIndex: 1,
        item: {},
        from: {},
        to: {},
      });
      expect(wrapper.emitted('input')[0][0]).toEqual([{ id: 2 }, { id: 1 }]);
      wrapper.unmount();
    });

    it('uses modelValue when list is not provided', async () => {
      const modelValue = [{ id: 1 }, { id: 2 }];
      const wrapper = mount(SortableList, {
        propsData: { modelValue },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      createOptionsCapture.onEnd({
        oldIndex: 0,
        newIndex: 1,
        item: {},
        from: {},
        to: {},
      });
      expect(wrapper.emitted('input')[0][0]).toEqual([{ id: 2 }, { id: 1 }]);
      wrapper.unmount();
    });

    it('uses value prop when list and modelValue are not provided', async () => {
      const modelValue = [{ x: 'a' }, { x: 'b' }];
      const wrapper = mount(SortableList, {
        propsData: { modelValue },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      createOptionsCapture.onEnd({
        oldIndex: 0,
        newIndex: 1,
        item: {},
        from: {},
        to: {},
      });

      expect(wrapper.emitted('input')[0][0]).toEqual([{ x: 'b' }, { x: 'a' }]);
      wrapper.unmount();
    });
  });

  describe('disabled', () => {
    it('destroys Sortable when disabled changes to true', async () => {
      const Sortable = require('sortablejs');
      const wrapper = mount(SortableList, {
        propsData: { list: defaultList },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      expect(Sortable.create).toHaveBeenCalledTimes(1);
      await wrapper.setProps({ disabled: true });
      await flushPromises();
      expect(mockDestroy).toHaveBeenCalledTimes(1);
      wrapper.unmount();
    });

    it('creates Sortable when disabled changes from true to false', async () => {
      const Sortable = require('sortablejs');
      const wrapper = mount(SortableList, {
        propsData: { list: defaultList, disabled: true },
        slots: { default: '<span>a</span>' },
      });
      await flushPromises();
      expect(Sortable.create).not.toHaveBeenCalled();
      await wrapper.setProps({ disabled: false });
      await flushPromises();
      expect(Sortable.create).toHaveBeenCalledTimes(1);
      wrapper.unmount();
    });
  });
});
