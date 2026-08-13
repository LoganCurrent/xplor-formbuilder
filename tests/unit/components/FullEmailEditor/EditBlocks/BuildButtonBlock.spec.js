import { mount } from '@vue/test-utils';
import BuildButtonBlock from '@/components/FullEmailEditor/EditBlocks/BuildButtonBlock';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus');
jest.mock('lodash', () => ({
  debounce: (fn) => fn,
}));

describe('BuildButtonBlock.vue', () => {
  let mocksOpts;

  const createWrapper = (props = {}) => {
    mocksOpts = createDefaultMocks();
    return mount(BuildButtonBlock, {
      ...mocksOpts,

      propsData: {
        currentElementProp: {
          content: 'Hey I am a Button!',
          tagName: 'mj-button',
          attributes: {
            href: null,
            align: 'center',
            color: '#DA1D1D',
            border: '0px none transparent',
            'css-class':
              'bb-hover bb-edit bb-uuid-3ae9a700-3b59-4aef-875f-0d0a7be8ef7b-6aba0e85-9185-4bf0-b398-bb0184e6a152 mj-button',
            'font-size': '14px',
            'font-family': 'Georgia, serif',
            'font-weight': 'normal',
            'padding-top': '10px',
            'padding-left': '25px',
            'border-radius': '3px',
            'inner-padding': '10px 25px',
            'padding-right': '25px',
            'padding-bottom': '40px',
            'text-transform': 'none',
            'background-color': '#FCDDCB',
            'container-background-color': null,
          },
        },
        font_family: {
          value: "'Montserrat', sans-serif",
          label: 'Montserrat',
          safe: false,
          extra_bold: false,
        },
        ...props,
      },
    });
  };
  it('Renders properly with some input fields and emits close event', async () => {
    const wrapper = createWrapper();
    await nextTick();
    expect(wrapper.find('[data-test-content-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-link-type-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-link-type-non-landing]').exists()).toBe(
      true
    );

    const saveBtn = wrapper.find('[data-test-save-button]');
    await saveBtn.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('editor.close');
    EventBus.$emit.mockReset();
  });

  it('Renders properly when font_family is null', async () => {
    const wrapper = createWrapper({
      currentElementProp: {
        content: 'Hey I am a Button!',
        tagName: 'mj-button',
        attributes: {
          href: null,
          align: 'center',
          color: '#DA1D1D',
          border: '0px none transparent',
          'css-class':
            'bb-hover bb-edit bb-uuid-3ae9a700-3b59-4aef-875f-0d0a7be8ef7b-6aba0e85-9185-4bf0-b398-bb0184e6a152 mj-button',
          'font-size': '14px',
          'font-family': null, // Set font-family to null
          'font-weight': 'normal',
          'padding-top': '10px',
          'padding-left': '25px',
          'border-radius': '3px',
          'inner-padding': '10px 25px',
          'padding-right': '25px',
          'padding-bottom': '40px',
          'text-transform': 'none',
          'background-color': '#FCDDCB',
          'container-background-color': null,
        },
      },
      font_family: null,
    });

    await nextTick();

    expect(wrapper.find('[data-test-content-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-link-type-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-save-button]').exists()).toBe(true);

    expect(wrapper.vm.currentElement.attributes['font-family']).toBe(null);
    expect(wrapper.vm.currentElement).toBeDefined();

    expect(wrapper.exists()).toBe(true);
    expect(wrapper.vm.$data).toBeDefined();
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

  it('should default border_color.hex to #000000 when border attribute has missing color on mount', async () => {
    const wrapper = createWrapper({
      currentElementProp: {
        content: 'Find Out More',
        tagName: 'mj-button',
        attributes: {
          href: null,
          align: 'center',
          color: '#FFFFFF',
          border: '2px Solid ',
          'css-class': 'bb-hover bb-edit bb-uuid-test mj-button',
          'font-size': '14px',
          'font-family': 'Georgia, serif',
          'font-weight': 'normal',
          'padding-top': '10px',
          'padding-left': '25px',
          'border-radius': '3px',
          'inner-padding': '10px 25px',
          'padding-right': '25px',
          'padding-bottom': '40px',
          'text-transform': 'none',
          'background-color': '#027ef2',
          'container-background-color': null,
        },
      },
    });

    await nextTick();

    expect(wrapper.vm.border_color.hex).toBe('#000000');
    expect(wrapper.vm.border_type).toBe('Solid');
  });

  it('should default border_color.hex to #000000 when border attribute color is empty string on mount', async () => {
    const wrapper = createWrapper({
      currentElementProp: {
        content: 'Find Out More',
        tagName: 'mj-button',
        attributes: {
          href: null,
          align: 'center',
          color: '#FFFFFF',
          border: '2px solid',
          'css-class': 'bb-hover bb-edit bb-uuid-test mj-button',
          'font-size': '14px',
          'font-family': 'Georgia, serif',
          'font-weight': 'normal',
          'padding-top': '10px',
          'padding-left': '25px',
          'border-radius': '3px',
          'inner-padding': '10px 25px',
          'padding-right': '25px',
          'padding-bottom': '40px',
          'text-transform': 'none',
          'background-color': '#027ef2',
          'container-background-color': null,
        },
      },
    });

    await nextTick();

    expect(wrapper.vm.border_color.hex).toBe('#000000');
    expect(wrapper.vm.border_type).toBe('Solid');
  });

  it('should preserve existing border_color.hex when border attribute has a valid color on mount', async () => {
    const wrapper = createWrapper({
      currentElementProp: {
        content: 'Book Here',
        tagName: 'mj-button',
        attributes: {
          href: null,
          align: 'center',
          color: '#FFFFFF',
          border: '2px solid #027ef2',
          'css-class': 'bb-hover bb-edit bb-uuid-test mj-button',
          'font-size': '14px',
          'font-family': 'Georgia, serif',
          'font-weight': 'normal',
          'padding-top': '10px',
          'padding-left': '25px',
          'border-radius': '3px',
          'inner-padding': '10px 25px',
          'padding-right': '25px',
          'padding-bottom': '40px',
          'text-transform': 'none',
          'background-color': '#027ef2',
          'container-background-color': null,
        },
      },
    });

    await nextTick();

    expect(wrapper.vm.border_color.hex).toBe('#027ef2');
    expect(wrapper.vm.border_type).toBe('Solid');
  });

  it('should have a valid border_color.hex default when border is none and user switches to Solid', async () => {
    const wrapper = createWrapper({
      currentElementProp: {
        content: 'Find Out More',
        tagName: 'mj-button',
        attributes: {
          href: null,
          align: 'center',
          color: '#FFFFFF',
          border: 'none',
          'css-class': 'bb-hover bb-edit bb-uuid-test mj-button',
          'font-size': '14px',
          'font-family': 'Georgia, serif',
          'font-weight': 'normal',
          'padding-top': '10px',
          'padding-left': '25px',
          'border-radius': '3px',
          'inner-padding': '10px 25px',
          'padding-right': '25px',
          'padding-bottom': '40px',
          'text-transform': 'none',
          'background-color': '#027ef2',
          'container-background-color': null,
        },
      },
    });

    await nextTick();

    expect(wrapper.vm.border_type).toBe('None');

    await wrapper.setData({ border_type: 'Solid' });
    await nextTick();

    expect(wrapper.vm.border_color.hex).toBe('#000000');
  });

  it('saves a new link via authAxios when user saves link from button editor', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets': { message: 'Link saved' },
    });

    const wrapper = createWrapper();
    await nextTick();

    await wrapper.setData({
      link_type: 'Web Address',
      link: 'https://example.com/promo',
      save_link: true,
      link_name: 'Promo Link',
    });

    await wrapper
      .findAll('button')
      .filter((btn) => btn.text().includes('Save Link'))
      .at(0)
      .trigger('click');
    await flushPromises();
    await nextTick();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/assets', {
      type: 'link',
      link: 'https://example.com/promo',
      link_name: 'Promo Link',
    });
    expect(wrapper.vm.save_link).toBe(false);
    expect(wrapper.vm.link_name).toBe('');

    resetIntegrationsAuthAxiosMocks();
  });
});
