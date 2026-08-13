import { mount } from '@vue/test-utils';
import BuildTextBlock from '@/components/FullEmailEditor/EditBlocks/BuildTextBlock';
import EventBus from '@/event-bus';
import { required } from '@vuelidate/validators';
import { nextTick } from 'vue';
import { createDefaultMocks, DEFAULT_USER_STATE } from 'tests/test-helpers';

jest.mock('@/event-bus');

window.tinymce = {
  init: jest.fn(),
  EditorManager: {
    execCommand: jest.fn(),
  },
};

const getV$Mocks = () => ({
  font_family: { required },
  currentElement: {
    attributes: {
      'font-size': { required },
      'line-height': { required },
      'letter-spacing': { required },
      'padding-top': { required },
      'padding-bottom': { required },
      'padding-left': { required },
    },
  },
  font_color: { hex: { required } },
});

const buildTextBlockDefaultProps = {
  currentElementProp: {
    content:
      'The best way to use text in email is to keep it short and sweet. If you need to explain something in length, it is best to place a link to the full information.',
    tagName: 'mj-text',
    attributes: {
      align: 'center',
      color: '#4A4A4A',
      'css-class':
        'bb-hover bb-edit bb-uuid-d1c5d817-677b-4e83-a8d8-8d1d1323385a-71402dde-a0da-4686-8895-29b363ed97a8 mj-text mobile-padding',
      'font-size': '16px',
      'font-style': null,
      'font-family': 'Ubuntu, Helvetica, Arial, sans-serif',
      'font-weight': 800,
      'line-height': '2',
      'padding-top': '15px',
      'padding-left': '25px',
      'padding-right': '25px',
      'letter-spacing': '0px',
      'padding-bottom': '15px',
      'text-transform': 'None',
      'container-background-color': null,
    },
  },
  font_color: {
    hex: '#4A4A4A',
  },
  background_color: {
    hex: null,
  },
  font_family: 'Ubuntu',
  sidebar_tabs: {
    build: true,
    style: false,
  },
};

function mountBuildTextBlockAsUIAWithVendors(activeVendors) {
  return mount(BuildTextBlock, {
    ...createDefaultMocks(
      {
        getters: { isUIAVendor: true },
        state: {
          user: {
            ...DEFAULT_USER_STATE,
            current_account: {
              ...DEFAULT_USER_STATE.current_account,
              active_vendors: activeVendors,
            },
          },
        },
      },
      { v$: getV$Mocks() }
    ),
    props: buildTextBlockDefaultProps,
  });
}

describe('BuildTextBlock.vue', () => {
  let wrapper;

  beforeAll(() => {
    wrapper = mount(BuildTextBlock, {
      ...createDefaultMocks(
        { getters: { isUIAVendor: false } },
        { v$: getV$Mocks() }
      ),
      propsData: {
        currentElementProp: {
          content:
            'The best way to use text in email is to keep it short and sweet. If you need to explain something in length, it is best to place a link to the full information.',
          tagName: 'mj-text',
          attributes: {
            align: 'center',
            color: '#4A4A4A',
            'css-class':
              'bb-hover bb-edit bb-uuid-d1c5d817-677b-4e83-a8d8-8d1d1323385a-71402dde-a0da-4686-8895-29b363ed97a8 mj-text mobile-padding',
            'font-size': '16px',
            'font-style': null,
            'font-family': 'Ubuntu, Helvetica, Arial, sans-serif',
            'font-weight': 800,
            'line-height': '2',
            'padding-top': '15px',
            'padding-left': '25px',
            'padding-right': '25px',
            'letter-spacing': '0px',
            'padding-bottom': '15px',
            'text-transform': 'None',
            'container-background-color': null,
          },
        },
        font_color: {
          hex: '#4A4A4A',
        },
        background_color: {
          hex: null,
        },
        font_family: 'Ubuntu',
        sidebar_tabs: {
          build: true,
          style: false,
        },
      },
    });
  });

  afterAll(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('Renders properly with some input fields and emits close event', async () => {
    await nextTick();
    expect(wrapper.find('[data-test-build-tab]').exists()).toBe(true);
    expect(wrapper.find('[data-test-personalizations]').exists()).toBe(true);

    const saveBtn = wrapper.find('[data-test-save-button]');
    await saveBtn.trigger('click');
    expect(EventBus.$emit.mock.calls[0][0]).toBe('editor.close');
    EventBus.$emit.mockReset();
  });

  it('Renders properly when font_family is null', async () => {
    const nullFontWrapper = mount(BuildTextBlock, {
      ...createDefaultMocks(
        { getters: { isUIAVendor: false } },
        {
          v$: {
            font_family: { required },
            currentElement: {
              attributes: {
                'font-size': {
                  required,
                },
                'line-height': {
                  required,
                },
                'letter-spacing': {
                  required,
                },
                'padding-top': {
                  required,
                },
                'padding-bottom': {
                  required,
                },
                'padding-left': {
                  required,
                },
              },
            },
            font_color: { hex: { required } },
          },
        }
      ),
      props: {
        currentElementProp: {
          content:
            'The best way to use text in email is to keep it short and sweet. If you need to explain something in length, it is best to place a link to the full information.',
          tagName: 'mj-text',
          attributes: {
            align: 'center',
            color: '#4A4A4A',
            'css-class':
              'bb-hover bb-edit bb-uuid-d1c5d817-677b-4e83-a8d8-8d1d1323385a-71402dde-a0da-4686-8895-29b363ed97a8 mj-text mobile-padding',
            'font-size': '16px',
            'font-style': null,
            'font-family': null, // Set font-family to null
            'font-weight': 800,
            'line-height': '2',
            'padding-top': '15px',
            'padding-left': '25px',
            'padding-right': '25px',
            'letter-spacing': '0px',
            'padding-bottom': '15px',
            'text-transform': 'None',
            'container-background-color': null,
          },
        },
        font_color: {
          hex: '#4A4A4A',
        },
        background_color: {
          hex: null,
        },
        font_family: null, // Set font_family to null
        sidebar_tabs: {
          build: true,
          style: false,
        },
      },
    });

    await nextTick();

    expect(nullFontWrapper.find('[data-test-build-tab]').exists()).toBe(true);
    expect(nullFontWrapper.find('[data-test-personalizations]').exists()).toBe(
      true
    );

    expect(nullFontWrapper.vm.currentElement.attributes['font-family']).toBe(
      null
    );
    expect(nullFontWrapper.vm.currentElement).toBeDefined();

    expect(nullFontWrapper.exists()).toBe(true);
    expect(nullFontWrapper.vm.$data).toBeDefined();

    nullFontWrapper.unmount();
  });

  it('Is footer blocking main content', async () => {
    const personalizationsContainer = wrapper.find(
      '[data-test-personalizations]'
    );
    const footer = wrapper.find('[data-footer]');

    if (footer.exists()) {
      const footerRect = footer.element.getBoundingClientRect();
      const containerRect =
        personalizationsContainer.element.getBoundingClientRect();

      const isBlocked = containerRect.bottom > footerRect.top;
      expect(isBlocked).toBe(false);
    }
  });

  it('renders merge tags when isUIAVendor returns true', async () => {
    wrapper.vm.$store.getters.isUIAVendor = true;
    wrapper.vm.$store.state.user.current_account.merge_tags = [
      { id: 1, label: 'First Name', identifier: 'first_name' },
      { id: 2, label: 'Last Name', identifier: 'last_name' },
    ];

    await nextTick();

    const mergeTagsContainer = wrapper.findAll('.personalization');
    expect(mergeTagsContainer[0].text()).toContain('First Name');
    expect(mergeTagsContainer[1].text()).toContain('Last Name');
  });

  it('Does not render element when "membr" exists in active_vendors array', async () => {
    const w = mountBuildTextBlockAsUIAWithVendors(['membr']);
    await nextTick();

    expect(w.find('[data-test-last-instructor]').exists()).toBe(false);
    expect(w.find('[data-test-last-visit-date]').exists()).toBe(false);
    w.unmount();
  });

  it('Does not render element when "field_services_sandbox" exists in active_vendors array', async () => {
    const w = mountBuildTextBlockAsUIAWithVendors(['field_services_sandbox']);
    await nextTick();

    expect(w.find('[data-test-last-instructor]').exists()).toBe(false);
    expect(w.find('[data-test-last-visit-date]').exists()).toBe(false);
    w.unmount();
  });
});
