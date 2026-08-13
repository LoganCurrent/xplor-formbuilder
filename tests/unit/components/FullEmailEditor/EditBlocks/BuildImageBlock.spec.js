import { mount } from '@vue/test-utils';
import BuildImageBlock from '@/components/FullEmailEditor/EditBlocks/BuildImageBlock';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/event-bus');

jest.mock('lodash', () => ({
  debounce: (fn) => fn,
}));
describe('BuildImageBlock.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const createWrapper = (props = {}) => {
    return mount(BuildImageBlock, {
      ...mocksOpts,
      propsData: {
        currentElementProp: {
          attributes: {
            src: 'image.jpg',
            href: '',
            align: 'left',
            width: '100px',
            'container-background-color': '#ffffff',
          },
          ...props,
        },
      },
    });
  };

  it('updates link_type and shows correct input', async () => {
    const wrapper = createWrapper();
    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    apolloSelect.vm.$emit('update:modelValue', 'Email Address');
    apolloSelect.vm.$emit('input', 'Email Address');
    await nextTick();
    expect(wrapper.vm.link_type).toBe('Email Address');
    expect(wrapper.find('input[type="email"]').exists()).toBe(true);
  });

  it('emits asset_browser.open when Replace is clicked', async () => {
    const wrapper = createWrapper();
    const spy = jest.spyOn(EventBus, '$emit');

    await wrapper.find('button').trigger('click');
    expect(spy).toHaveBeenCalledWith('asset_browser.open');
  });

  it('should prepend "http://" if link_type is "Web Address" and link does not start with "http" or contain "_"', async () => {
    const wrapper = createWrapper();

    await wrapper.setData({
      link: 'example.com',
      link_type: 'Web Address',
      currentElement: { attributes: { href: null } },
    });

    wrapper.vm.hrefEdited();

    expect(wrapper.vm.currentElement.attributes.href).toBe(
      'http://example.com'
    );
  });

  it('should not prepend "http://" if link_type is "Web Address" and link is merge tag identifier', async () => {
    const wrapper = createWrapper();

    await wrapper.setData({
      link: '[%tag_added%]',
      link_type: 'Web Address',
      currentElement: { attributes: { href: null } },
    });

    wrapper.vm.hrefEdited();

    expect(wrapper.vm.currentElement.attributes.href).toBe('[%tag_added%]');
  });

  it('should not prepend with "http://" the link if it already starts with "http"', async () => {
    const wrapper = createWrapper();

    await wrapper.setData({
      link: 'http://example.com',
      link_type: 'Web Address',
      currentElement: { attributes: { href: null } },
    });

    wrapper.vm.hrefEdited();
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(wrapper.vm.currentElement.attributes.href).toBe(
      'http://example.com'
    );
  });

  it('should not prepend with "http://" if link is merge tag identifier', async () => {
    const wrapper = createWrapper();

    await wrapper.setData({
      link: '[%added%]',
      link_type: 'Web Address',
      currentElement: { attributes: { href: null } },
    });

    wrapper.vm.hrefEdited();
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(wrapper.vm.currentElement.attributes.href).toBe('[%added%]');
  });

  it('sets image alignment correctly when clicked', async () => {
    const wrapper = createWrapper();
    wrapper.findAll('.alignment').at(2).trigger('click');
    expect(wrapper.vm.currentElement.attributes.align).toBe('right');
  });

  it('updates width when input is edited', async () => {
    const wrapper = createWrapper();
    const input = wrapper.find('[data-testid="image-width"]');
    input.element.value = '300';
    await input.trigger('input');
    await nextTick();
    expect(wrapper.vm.currentElement.attributes.width).toBe('300px');
  });

  it('syncLinkFromElement removes href when value is "null"', () => {
    const ctx = { link: 'stale' };
    const el = { attributes: { href: 'null' } };

    const changed = BuildImageBlock.methods.syncLinkFromElement.call(ctx, el);

    expect(changed).toBe(true);
    expect(el.attributes).not.toHaveProperty('href');
    expect(ctx.link).toBe('');
  });

  it('syncLinkFromElement strips mailto prefix for input value', () => {
    const ctx = { link: '' };
    const el = { attributes: { href: 'mailto:test@example.com' } };
    const changed = BuildImageBlock.methods.syncLinkFromElement.call(ctx, el);
    expect(changed).toBe(false);
    expect(ctx.link).toBe('test@example.com');
  });

  it('hrefEdited removes href when link is empty or whitespace', async () => {
    const wrapper = createWrapper();
    await wrapper.setData({
      link: '   ',
      link_type: 'Web Address',
      currentElement: { attributes: { href: 'http://old.example' } },
    });

    wrapper.vm.hrefEdited();

    expect(wrapper.vm.currentElement.attributes).not.toHaveProperty('href');
  });
});
