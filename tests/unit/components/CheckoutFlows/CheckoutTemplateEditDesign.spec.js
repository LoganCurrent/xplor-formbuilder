import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import updateLandingPageURL from '@/utils/updateLandingPageURL';
import CheckoutTemplateEditDesign from '@/components/CheckoutFlows/CheckoutTemplateEditDesign.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getLandingPageTemplatePreview: jest.fn(),
  updateCheckoutFlow: jest.fn(),
  uploadImageCheckoutFlow: jest.fn(),
}));

jest.mock('@/utils/updateLandingPageURL', () => jest.fn((html) => html));

const PREVIEW_HTML =
  '<!DOCTYPE html><html><body><script src="https://assets.brandbot.com/landing-pages/js/app.js"></script></body></html>';

const mockTemplate = {
  id: 1,
  fields: JSON.stringify([
    { key: 'button_color', type: 'color', order: 1, default: '#fff' },
  ]),
};

const mockCheckoutflow = {
  id: 42,
  uuid: 'test-uuid-1234',
  settings: {
    template: { button_color: '#000' },
  },
};

function mountComponent(featureFlagEnabled = false) {
  return shallowMount(CheckoutTemplateEditDesign, {
    props: {
      checkoutflow: mockCheckoutflow,
      template: mockTemplate,
    },
    ...createDefaultMocks({
      featureFlags: {
        landingPageEditDesignUrlRewrite: featureFlagEnabled,
      },
      getters: {
        currentAccountSubdomain: 'testaccount',
      },
    }),
  });
}

describe('CheckoutTemplateEditDesign.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getLandingPageTemplatePreview.mockResolvedValue(PREVIEW_HTML);
  });

  describe('fetchPreview', () => {
    it('calls getLandingPageTemplatePreview with correct payload', async () => {
      const wrapper = mountComponent(false);
      await wrapper.vm.fetchPreview();

      expect(api.getLandingPageTemplatePreview).toHaveBeenCalledWith(
        {
          checkoutflow_uuid: mockCheckoutflow.uuid,
          template_id: mockTemplate.id,
        },
        'testaccount'
      );
    });

    describe('when landingPageEditDesignUrlRewrite flag is OFF', () => {
      it('does NOT call updateLandingPageURL', async () => {
        const wrapper = mountComponent(false);

        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(updateLandingPageURL).not.toHaveBeenCalled();
      });

      it('writes the raw preview HTML into the iframe', async () => {
        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(false);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          PREVIEW_HTML
        );
      });
    });

    describe('when landingPageEditDesignUrlRewrite flag is ON', () => {
      it('calls updateLandingPageURL with the preview response', async () => {
        const wrapper = mountComponent(true);

        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(updateLandingPageURL).toHaveBeenCalledWith(PREVIEW_HTML);
      });

      it('writes the transformed HTML into the iframe', async () => {
        const TRANSFORMED_HTML =
          '<!DOCTYPE html><html><body><script src="https://assets.brandbot.com/landing-page-service/prod/js/app.js"></script></body></html>';
        updateLandingPageURL.mockReturnValue(TRANSFORMED_HTML);

        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(true);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          TRANSFORMED_HTML
        );
      });

      it('still writes preview HTML if updateLandingPageURL throws', async () => {
        updateLandingPageURL.mockImplementation(() => {
          throw new Error('transform error');
        });

        const mockIframe = {
          contentWindow: {
            document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
          },
        };
        jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

        const wrapper = mountComponent(true);
        await wrapper.vm.fetchPreview();
        await wrapper.vm.$nextTick();

        expect(mockIframe.contentWindow.document.write).toHaveBeenCalledWith(
          PREVIEW_HTML
        );
      });
    });
  });

  describe('changeLogo', () => {
    it('uploads, persists template via updateCheckoutFlow, then refreshes preview', async () => {
      const templateWithImage = {
        ...mockTemplate,
        fields: JSON.stringify([
          { key: 'hero_image', type: 'image', order: 1, default: '' },
        ]),
      };

      api.uploadImageCheckoutFlow.mockResolvedValue({
        url: 'https://assets.brandbot.com/new.png',
      });
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });

      const mockIframe = {
        contentWindow: {
          document: { open: jest.fn(), write: jest.fn(), close: jest.fn() },
        },
      };
      jest.spyOn(document, 'getElementById').mockReturnValue(mockIframe);

      const wrapper = shallowMount(CheckoutTemplateEditDesign, {
        props: {
          checkoutflow: mockCheckoutflow,
          template: templateWithImage,
        },
        ...createDefaultMocks({
          featureFlags: {
            landingPageEditDesignUrlRewrite: false,
          },
          getters: {
            currentAccountSubdomain: 'testaccount',
          },
        }),
      });

      await flushPromises();
      await wrapper.vm.$nextTick();
      api.getLandingPageTemplatePreview.mockClear();

      const file = new File(['x'], 'logo.png', { type: 'image/png' });
      await wrapper.vm.changeLogo({
        data: { key: 'hero_image' },
        file,
      });
      await flushPromises();
      await wrapper.vm.$nextTick();

      expect(api.uploadImageCheckoutFlow).toHaveBeenCalledTimes(1);
      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: {
            template: expect.objectContaining({
              hero_image: 'https://assets.brandbot.com/new.png',
              button_color: '#000',
            }),
          },
        },
        mockCheckoutflow.id
      );
      expect(api.getLandingPageTemplatePreview).toHaveBeenCalled();
    });
  });

  describe('formFields initialization', () => {
    const SAVED_LOGO_URL =
      'https://testaccount.brandbot-checkout.com/saved-logo.png';
    const TEMPLATE_DEFAULT_LOGO =
      'https://assets.brandbot.com/accounts/0/template-default-logo.png';

    const templateWithLogo = {
      id: 1,
      fields: JSON.stringify([
        {
          key: 'key-logo',
          type: 'image',
          order: 0,
          default: TEMPLATE_DEFAULT_LOGO,
        },
        { key: 'button_color', type: 'color', order: 1, default: '#fff' },
      ]),
    };

    const checkoutflowWithSavedLogo = {
      id: 42,
      uuid: 'test-uuid-1234',
      settings: {
        template: {
          'key-logo': SAVED_LOGO_URL,
          button_color: '#000',
        },
      },
    };

    function mountWithLogo() {
      return shallowMount(CheckoutTemplateEditDesign, {
        props: {
          checkoutflow: checkoutflowWithSavedLogo,
          template: templateWithLogo,
        },
        ...createDefaultMocks({
          featureFlags: { landingPageEditDesignUrlRewrite: false },
          getters: { currentAccountSubdomain: 'testaccount' },
        }),
      });
    }

    it('loads the saved key-logo URL into formFields instead of the template default', () => {
      const wrapper = mountWithLogo();

      expect(wrapper.vm.formFields['key-logo']).toBe(SAVED_LOGO_URL);
      expect(wrapper.vm.formFields['key-logo']).not.toBe(TEMPLATE_DEFAULT_LOGO);
      expect(wrapper.vm.formFields.button_color).toBe('#000');
    });

    it('preserves the saved key-logo when saveDetails sends the template payload', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });

      const wrapper = mountWithLogo();
      wrapper.vm.saveDetails();
      await flushPromises();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: {
            template: expect.objectContaining({
              'key-logo': SAVED_LOGO_URL,
              button_color: '#000',
            }),
          },
        },
        checkoutflowWithSavedLogo.id
      );
    });

    it('clears the saved logo so Save and Exit can persist empty space', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });
      const wrapper = mountWithLogo();

      wrapper.vm.clearImage('key-logo');
      expect(wrapper.vm.formFields['key-logo']).toBe('');
      expect(wrapper.vm.allFieldsValid).toBe(true);

      wrapper.vm.saveDetails();
      await flushPromises();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: {
            template: expect.objectContaining({
              'key-logo': '',
            }),
          },
        },
        checkoutflowWithSavedLogo.id
      );
    });
  });

  describe('visual editor', () => {
    function mountVisualEditor() {
      return shallowMount(CheckoutTemplateEditDesign, {
        props: {
          checkoutflow: mockCheckoutflow,
          template: mockTemplate,
        },
        ...createDefaultMocks({
          featureFlags: {
            landingPageEditDesignUrlRewrite: false,
            landingPageVisualEditor: true,
          },
          getters: {
            currentAccountSubdomain: 'testaccount',
          },
        }),
      });
    }

    it('seeds a default page layout onto key-page-layout', () => {
      const wrapper = mountVisualEditor();
      expect(wrapper.vm.formFields['key-page-layout']).toContain(
        'system.checkoutPackage'
      );
      expect(wrapper.vm.pageLayout.blocks[0].type).toBe('system.title');
    });

    it('inserts a heading after the title without saving until Save and Exit', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });
      const wrapper = mountVisualEditor();
      api.updateCheckoutFlow.mockClear();
      wrapper.vm.insertAt('sys-title', 'heading');

      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('heading');
      expect(api.updateCheckoutFlow).not.toHaveBeenCalled();

      wrapper.vm.syncLayoutIntoFormFields();
      expect(wrapper.vm.formFields['key-page-layout']).toContain(
        '"type":"heading"'
      );

      wrapper.vm.saveDetails();
      await flushPromises();
      expect(api.updateCheckoutFlow).toHaveBeenCalledTimes(1);
      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: expect.objectContaining({
            template: expect.objectContaining({
              'key-page-layout': expect.stringContaining('"type":"heading"'),
            }),
            name: '',
            description: '',
            button_text: '',
            email: '',
            phone: '',
          }),
        },
        mockCheckoutflow.id
      );
    });

    it('saves title, body, and contact copy from the canvas', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'ok' });
      const wrapper = mountVisualEditor();
      wrapper.vm.onCanvasSettingUpdate({ key: 'name', value: 'Fall Camp' });
      wrapper.vm.onCanvasSettingUpdate({
        key: 'description',
        value: 'A new camp',
      });
      wrapper.vm.onCanvasSettingUpdate({
        key: 'button_text',
        value: 'Join now',
      });
      wrapper.vm.onCanvasSettingUpdate({
        key: 'button_color',
        value: '#c41e3a',
      });
      wrapper.vm.onCanvasSettingUpdate({
        key: 'email',
        value: 'help@example.com',
      });
      wrapper.vm.onCanvasSettingUpdate({
        key: 'phone',
        value: '555-0100',
      });

      wrapper.vm.saveDetails();
      await flushPromises();
      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        {
          settings: expect.objectContaining({
            name: 'Fall Camp',
            description: 'A new camp',
            button_text: 'Join now',
            button_color: '#c41e3a',
            email: 'help@example.com',
            phone: '555-0100',
          }),
        },
        mockCheckoutflow.id
      );
    });

    it('renders the in-app canvas instead of the remote iframe', () => {
      const wrapper = mountVisualEditor();
      expect(wrapper.findComponent({ name: 'LandingPageDesignCanvas' }).exists()).toBe(
        true
      );
      expect(wrapper.find('iframe').exists()).toBe(false);
    });

    it('returns to page chrome when the inspector is closed', async () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.selectedBlockId = 'sys-title';
      await wrapper.vm.$nextTick();
      wrapper.findComponent({ name: 'LandingPageDesignInspector' }).vm.$emit('close');
      expect(wrapper.vm.selectedBlockId).toBeNull();
    });

    it('deselects when the preview pane is clicked outside the form', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.selectedBlockId = 'sys-title';
      wrapper.vm.onPreviewPaneClick({
        target: { closest: () => null },
      });
      expect(wrapper.vm.selectedBlockId).toBeNull();
    });

    it('keeps the selection when the form is clicked', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.selectedBlockId = 'sys-title';
      wrapper.vm.onPreviewPaneClick({
        target: {
          closest: (selector) => (selector === '.canvas-card' ? {} : null),
        },
      });
      expect(wrapper.vm.selectedBlockId).toBe('sys-title');
    });

    it('forwards preview pane drags to the canvas drop target', () => {
      const wrapper = mountVisualEditor();
      const canvas = {
        isDropArmed: true,
        updateDropTargetFromPoint: jest.fn(),
        onCanvasDropEvent: jest.fn(),
      };
      jest.spyOn(wrapper.vm, 'previewCanvas').mockReturnValue(canvas);
      const event = {
        target: { closest: () => null },
        clientX: 400,
        clientY: 20,
        dataTransfer: {},
      };
      wrapper.vm.onPreviewPaneDragOver(event);
      expect(canvas.updateDropTargetFromPoint).toHaveBeenCalledWith(event);
      wrapper.vm.onPreviewPaneDrop(event);
      expect(canvas.onCanvasDropEvent).toHaveBeenCalledWith(event);
    });

    it('previews a hovered font on the page or selected component', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.onPageFontPreview('Roboto');
      expect(wrapper.vm.previewFontFamily).toBe('Roboto');
      expect(wrapper.vm.previewBlockId).toBeNull();
      wrapper.vm.selectedBlockId = 'sys-title';
      wrapper.vm.onBlockFontPreview('Open Sans');
      expect(wrapper.vm.previewFontFamily).toBe('Open Sans');
      expect(wrapper.vm.previewBlockId).toBe('sys-title');
      wrapper.vm.onBlockFontPreview(null);
      expect(wrapper.vm.previewFontFamily).toBeNull();
    });

    it('cancels an armed palette component when Escape is pressed', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.armedBlockType = 'text';
      wrapper.vm.onEditorShortcut({ key: 'Escape', preventDefault: jest.fn() });
      expect(wrapper.vm.armedBlockType).toBeNull();
    });

    it('places a heading inside a columns block', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.onCanvasDrop({ afterId: 'sys-title', type: 'columns' });
      const columnsId = wrapper.vm.pageLayout.blocks[1].id;
      wrapper.vm.onCanvasDrop({
        afterId: null,
        type: 'heading',
        parentId: columnsId,
        columnIndex: 0,
      });
      expect(wrapper.vm.pageLayout.blocks[1].columns[0][0].type).toBe('heading');
    });

    it('moves the default title into a columns block', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.onCanvasDrop({ afterId: 'sys-title', type: 'columns' });
      const columnsId = wrapper.vm.pageLayout.blocks[1].id;
      wrapper.vm.onCanvasMove({
        id: 'sys-title',
        afterId: null,
        parentId: columnsId,
        columnIndex: 0,
      });
      const columns = wrapper.vm.pageLayout.blocks.find(
        (block) => block.id === columnsId
      );
      expect(columns.columns[0][0].type).toBe('system.title');
      expect(
        wrapper.vm.pageLayout.blocks.some((block) => block.id === 'sys-title')
      ).toBe(false);
    });

    it('keeps Custom Name and Custom Description after deleting their columns', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.onCanvasDrop({ afterId: 'sys-title', type: 'columns' });
      const columnsId = wrapper.vm.pageLayout.blocks[1].id;
      wrapper.vm.onCanvasMove({
        id: 'sys-title',
        afterId: null,
        parentId: columnsId,
        columnIndex: 0,
      });
      wrapper.vm.onCanvasMove({
        id: 'sys-description',
        afterId: null,
        parentId: columnsId,
        columnIndex: 1,
      });
      wrapper.vm.selectedBlockId = columnsId;
      wrapper.vm.onRemoveSelectedBlock();
      expect(
        wrapper.vm.pageLayout.blocks.some((block) => block.id === columnsId)
      ).toBe(false);
      expect(
        wrapper.vm.pageLayout.blocks.some(
          (block) => block.type === 'system.title'
        )
      ).toBe(true);
      expect(
        wrapper.vm.pageLayout.blocks.some(
          (block) => block.type === 'system.description'
        )
      ).toBe(true);
    });

    it('places a palette drop onto the canvas after the title', async () => {
      const wrapper = mountVisualEditor();
      api.updateCheckoutFlow.mockClear();
      wrapper.vm.onCanvasDrop({ afterId: 'sys-title', type: 'heading' });

      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('heading');
      expect(wrapper.vm.selectedBlockId).toBe(
        wrapper.vm.pageLayout.blocks[1].id
      );
      expect(api.updateCheckoutFlow).not.toHaveBeenCalled();
    });

    it('moves a default checkout block when it is dragged', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.onCanvasMove({ id: 'sys-checkout', afterId: null });
      expect(wrapper.vm.pageLayout.blocks[0].type).toBe(
        'system.checkoutPackage'
      );
    });

    it('does not fetch the remote preview while the canvas is in use', async () => {
      api.getLandingPageTemplatePreview.mockClear();
      const wrapper = mountVisualEditor();
      await wrapper.vm.fetchPreview();
      expect(api.getLandingPageTemplatePreview).not.toHaveBeenCalled();
    });

    it('undoes an inserted heading and restores the previous layout', () => {
      const wrapper = mountVisualEditor();
      const originalTypes = wrapper.vm.pageLayout.blocks.map(
        (block) => block.type
      );
      wrapper.vm.insertAt('sys-title', 'heading');
      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('heading');
      expect(wrapper.vm.canUndoDesign).toBe(true);
      wrapper.vm.undoDesign();
      expect(wrapper.vm.pageLayout.blocks.map((block) => block.type)).toEqual(
        originalTypes
      );
      expect(wrapper.vm.canUndoDesign).toBe(false);
    });

    it('coalesces spacing updates on a block into one undo step', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.selectedBlockId = 'sys-title';
      wrapper.vm.onBlockPropsUpdate({ paddingTop: 10 });
      wrapper.vm.onBlockPropsUpdate({ paddingTop: 24 });
      wrapper.vm.onBlockPropsUpdate({ paddingLeft: 40 });
      expect(wrapper.vm.pageLayout.blocks[0].props.paddingTop).toBe(24);
      expect(wrapper.vm.pageLayout.blocks[0].props.paddingLeft).toBe(40);
      wrapper.vm.undoDesign();
      expect(wrapper.vm.pageLayout.blocks[0].props.paddingTop).toBeUndefined();
      expect(wrapper.vm.pageLayout.blocks[0].props.paddingLeft).toBeUndefined();
      expect(wrapper.vm.canUndoDesign).toBe(false);
    });

    it('coalesces chrome colour drags into one undo step', () => {
      const wrapper = mountVisualEditor();
      const original = wrapper.vm.formFields.button_color;
      wrapper.vm.onChromeFieldUpdate({
        key: 'button_color',
        value: '#111111',
        coalesceKey: 'chrome:color:button_color',
      });
      wrapper.vm.onChromeFieldUpdate({
        key: 'button_color',
        value: '#222222',
        coalesceKey: 'chrome:color:button_color',
      });
      expect(wrapper.vm.formFields.button_color).toBe('#222222');
      wrapper.vm.undoDesign();
      expect(wrapper.vm.formFields.button_color).toBe(original);
    });

    it('clears redo when a new change is made after undo', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.insertAt('sys-title', 'heading');
      wrapper.vm.undoDesign();
      expect(wrapper.vm.canRedoDesign).toBe(true);
      wrapper.vm.insertAt('sys-title', 'text');
      expect(wrapper.vm.canRedoDesign).toBe(false);
      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('text');
    });

    it('undoes with Ctrl+Z and redoes with Ctrl+Shift+Z', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.insertAt('sys-title', 'heading');
      const preventDefault = jest.fn();
      const stopPropagation = jest.fn();
      wrapper.vm.onEditorShortcut({
        key: 'z',
        code: 'KeyZ',
        ctrlKey: true,
        preventDefault,
        stopPropagation,
        target: document.body,
      });
      expect(preventDefault).toHaveBeenCalled();
      expect(wrapper.vm.pageLayout.blocks[1].type).not.toBe('heading');
      wrapper.vm.onEditorShortcut({
        key: 'z',
        code: 'KeyZ',
        ctrlKey: true,
        shiftKey: true,
        preventDefault,
        stopPropagation,
        target: document.body,
      });
      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('heading');
    });

    it('undoes typed heading text with Ctrl+Z', () => {
      const wrapper = mountVisualEditor();
      wrapper.vm.insertAt('sys-title', 'heading');
      const id = wrapper.vm.pageLayout.blocks[1].id;
      wrapper.vm.onCanvasTextUpdate({ id, text: 'Hello camp' });
      expect(wrapper.vm.pageLayout.blocks[1].props.text).toBe('Hello camp');
      const preventDefault = jest.fn();
      wrapper.vm.onEditorShortcut({
        key: 'z',
        code: 'KeyZ',
        ctrlKey: true,
        preventDefault,
        stopPropagation: jest.fn(),
        target: { isContentEditable: true, tagName: 'H2' },
      });
      expect(preventDefault).toHaveBeenCalled();
      expect(wrapper.vm.pageLayout.blocks[1].props.text).toBe('Heading');
    });
  });

  describe('demoMode', () => {
    function mountDemoEditor() {
      return shallowMount(CheckoutTemplateEditDesign, {
        ...createDefaultMocks({
          featureFlags: {
            landingPageVisualEditor: false,
          },
          getters: {
            currentAccountSubdomain: 'testaccount',
          },
        }),
        props: {
          checkoutflow: mockCheckoutflow,
          template: mockTemplate,
          demoMode: true,
        },
      });
    }

    it('enables the visual editor without the feature flag', () => {
      const wrapper = mountDemoEditor();
      expect(wrapper.props('demoMode')).toBe(true);
      expect(wrapper.vm.isVisualEditorEnabled).toBe(true);
      expect(
        wrapper.findComponent({ name: 'LandingPageDesignCanvas' }).exists()
      ).toBe(true);
    });

    it('does not save checkout flow changes', () => {
      const wrapper = mountDemoEditor();
      api.updateCheckoutFlow.mockClear();
      expect(wrapper.vm.$props.demoMode).toBe(true);
      wrapper.vm.saveDetails();
      expect(api.updateCheckoutFlow).not.toHaveBeenCalled();
    });

    it('does not upload block images', () => {
      const wrapper = mountDemoEditor();
      api.uploadImageCheckoutFlow.mockClear();
      wrapper.vm.selectedBlockId = wrapper.vm.pageLayout.blocks[0].id;
      wrapper.vm.onBlockImageUpload({ file: new File(['x'], 'photo.png') });
      expect(api.uploadImageCheckoutFlow).not.toHaveBeenCalled();
    });

    it('undoes an inserted heading in demo mode', () => {
      const wrapper = mountDemoEditor();
      wrapper.vm.insertAt('sys-title', 'heading');
      expect(wrapper.vm.canUndoDesign).toBe(true);
      expect(wrapper.vm.pageLayout.blocks[1].type).toBe('heading');
      wrapper.vm.undoDesign();
      expect(wrapper.vm.pageLayout.blocks[1].type).not.toBe('heading');
      expect(wrapper.vm.canRedoDesign).toBe(true);
    });
  });
});
