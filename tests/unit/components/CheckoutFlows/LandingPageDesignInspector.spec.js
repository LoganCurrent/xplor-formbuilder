import { shallowMount } from '@vue/test-utils';
import LandingPageDesignInspector from '@/components/CheckoutFlows/LandingPageDesignInspector.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { createCustomBlock, CUSTOM_BUTTON, CUSTOM_CARD, CUSTOM_HEADING, CUSTOM_IMAGE, CUSTOM_SECTION, CHECKOUT_CARD_ID } from '@/utils/landingPageLayout';

describe('LandingPageDesignInspector.vue', () => {
  it('shows heading typography controls for a selected heading', async () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    heading.props.text = 'Hello';
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: heading },
      ...createDefaultMocks(),
    });

    expect(wrapper.text()).toContain('Heading');
    expect(wrapper.vm.showsTypography).toBe(true);
    expect(wrapper.vm.showsContentWidth).toBe(true);
    expect(wrapper.vm.propValue('width', 100)).toBe(100);
    expect(wrapper.vm.propValue('align', 'center')).toBe('center');
    expect(wrapper.find('[aria-label="Left"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Center"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Right"]').exists()).toBe(true);
    expect(wrapper.vm.propValue('text', '')).toBe('Hello');
    expect(wrapper.find('[aria-label="Bold"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Italic"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Underline"]').exists()).toBe(true);
    expect(wrapper.find('[aria-label="Strikethrough"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Decoration');
    expect(wrapper.text()).toContain('Click this text on the page to edit');
    await wrapper.find('[aria-label="Bold"]').trigger('click');
    expect(wrapper.emitted('format-inline')[0][0]).toBe('bold');
    await wrapper.find('[aria-label="Underline"]').trigger('click');
    expect(wrapper.emitted('format-inline')[1][0]).toBe('underline');
    await wrapper.find('[aria-label="Strikethrough"]').trigger('click');
    expect(wrapper.emitted('format-inline')[2][0]).toBe('strikeThrough');
  });

  it('highlights format buttons when the selection is decorated', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: heading,
        activeFormats: {
          bold: true,
          italic: true,
          underline: true,
          strikeThrough: true,
        },
      },
      ...createDefaultMocks(),
    });

    const bold = wrapper.find('[aria-label="Bold"]');
    const italic = wrapper.find('[aria-label="Italic"]');
    const underline = wrapper.find('[aria-label="Underline"]');
    const strike = wrapper.find('[aria-label="Strikethrough"]');
    expect(bold.classes()).toContain('active');
    expect(italic.classes()).toContain('active');
    expect(underline.classes()).toContain('active');
    expect(strike.classes()).toContain('active');
    expect(bold.attributes('aria-pressed')).toBe('true');
    expect(strike.attributes('aria-pressed')).toBe('true');
  });

  it('shows bold and italic controls for Title', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: {
          id: 'sys-title',
          type: 'system.title',
          locked: true,
        },
      },
      ...createDefaultMocks(),
    });

    expect(wrapper.vm.showsFormatBar).toBe(true);
    expect(wrapper.find('[aria-label="Bold"]').exists()).toBe(true);
  });

  it('shows decoration controls for buttons and Buy now', () => {
    const button = createCustomBlock(CUSTOM_BUTTON);
    const buttonWrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: button },
      ...createDefaultMocks(),
    });
    expect(buttonWrapper.vm.showsFormatBar).toBe(true);
    expect(buttonWrapper.vm.showsTypography).toBe(true);
    expect(buttonWrapper.find('[aria-label="Bold"]').exists()).toBe(true);

    const checkoutWrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: {
          id: 'sys-checkout',
          type: 'system.checkoutPackage',
          locked: true,
        },
      },
      ...createDefaultMocks(),
    });
    expect(checkoutWrapper.vm.showsFormatBar).toBe(true);
    expect(checkoutWrapper.find('[aria-label="Italic"]').exists()).toBe(true);
  });

  it('emits update-props when patch is called', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: heading },
      ...createDefaultMocks(),
    });

    wrapper.vm.patch({ fontSize: 28 });
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ fontSize: 28 });
  });

  it('shows the page chrome slot when nothing is selected', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: null },
      slots: { default: '<div class="chrome-slot">Page chrome</div>' },
      ...createDefaultMocks(),
    });

    expect(wrapper.text()).toContain('Page');
    expect(wrapper.find('.chrome-slot').exists()).toBe(true);
  });

  it('shows typography controls for a selected system title', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: { id: 'sys-title', type: 'system.title', locked: true },
      },
      ...createDefaultMocks(),
    });

    expect(wrapper.text()).toContain('Title');
    expect(wrapper.vm.showsSystemTypography).toBe(true);
    expect(wrapper.vm.showsContentWidth).toBe(true);
    expect(wrapper.vm.systemFontSize).toBe(18);
    expect(wrapper.vm.propValue('align', 'center')).toBe('center');
    expect(wrapper.vm.alignChoices).toHaveLength(3);
    expect(wrapper.find('[aria-label="Left"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Click this text on the page to edit');
  });

  it('shows the page font for a system title with no override', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: { id: 'sys-title', type: 'system.title', locked: true },
        pageFont: 'Open Sans',
      },
      ...createDefaultMocks(),
    });

    expect(wrapper.vm.propValue('fontFamily', wrapper.vm.pageFont)).toBe(
      'Open Sans'
    );
  });

  it('emits preview-font while hovering a font option', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: heading },
      ...createDefaultMocks(),
    });
    wrapper.vm.onFontPreview('Roboto');
    expect(wrapper.emitted('preview-font')[0][0]).toBe('Roboto');
  });

  it('ends the history gesture after a colour commit', () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: heading },
      ...createDefaultMocks(),
    });
    wrapper.vm.commitColor({ color: '#ff0000' });
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ color: '#ff0000' });
    expect(wrapper.emitted('end-history-gesture')).toBeTruthy();
  });

  it('emits close from the block inspector header', async () => {
    const heading = createCustomBlock(CUSTOM_HEADING);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: heading },
      ...createDefaultMocks(),
    });

    await wrapper.find('.inspector-close').trigger('click');
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('shows width, align, colour, and typography for Buy now + footer', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: {
          id: 'sys-checkout',
          type: 'system.checkoutPackage',
          locked: true,
        },
        pageCopy: { button_color: '#112233' },
      },
      ...createDefaultMocks(),
    });

    expect(wrapper.text()).toContain('Buy now + footer');
    expect(wrapper.text()).toContain('Button Align');
    expect(wrapper.vm.showsSystemAlign).toBe(true);
    expect(wrapper.vm.showsContentWidth).toBe(true);
    expect(wrapper.vm.showsSystemTypography).toBe(true);
    expect(wrapper.vm.systemFontSize).toBe(16);
    expect(wrapper.vm.isCheckoutPackage).toBe(true);
    expect(wrapper.vm.propValue('width', 100)).toBe(100);
    expect(wrapper.vm.settingValue('button_color', '#00152A')).toBe('#112233');
    wrapper.vm.patchSetting('button_color', '#ff0000');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'button_color',
      value: '#ff0000',
    });
  });

  it('blurs the active inspector field when Enter is pressed', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: { id: 'sys-title', type: 'system.title', locked: true },
      },
      ...createDefaultMocks(),
    });
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    const blur = jest.spyOn(input, 'blur');
    wrapper.vm.onInspectorEnter({
      target: input,
      preventDefault: jest.fn(),
      stopPropagation: jest.fn(),
    });
    expect(blur).toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it('shows card chrome controls and lets checkout cards be removed from the inspector', () => {
    const extra = createCustomBlock(CUSTOM_CARD);
    const extraWrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: extra },
      ...createDefaultMocks(),
    });
    expect(extraWrapper.text()).toContain('Card');
    expect(extraWrapper.vm.isLayoutBlock).toBe(true);
    expect(extraWrapper.vm.canRemoveLayoutBlock).toBe(true);
    expect(extraWrapper.vm.propValue('backgroundColor', '#ffffff')).toBe('#ffffff');

    const checkoutWrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: {
          id: CHECKOUT_CARD_ID,
          type: CUSTOM_CARD,
          locked: true,
          props: extra.props,
        },
      },
      ...createDefaultMocks(),
    });
    expect(checkoutWrapper.vm.canRemoveLayoutBlock).toBe(true);
    expect(extraWrapper.vm.propValue('align', 'center')).toBe('center');
    expect(extraWrapper.vm.propValue('verticalAlign', 'top')).toBe('middle');
    expect(extraWrapper.vm.propValue('contentAlign', 'top')).toBe('top');
    expect(extraWrapper.vm.propValue('width', 100)).toBe(60);
    expect(extraWrapper.vm.propValue('borderRadius', 0)).toBe(0);
    expect(extraWrapper.vm.propValue('minHeight', 0)).toBe(50);
    expect(extraWrapper.vm.verticalAlignChoices.map((item) => item.value)).toEqual([
      'top',
      'middle',
      'bottom',
      'stretch',
    ]);
    expect(extraWrapper.vm.contentAlignChoices.map((item) => item.value)).toEqual([
      'top',
      'center',
      'bottom',
    ]);
    expect(extraWrapper.text()).toContain('Horizontal position');
    expect(extraWrapper.text()).toContain('Vertical position');
    expect(extraWrapper.text()).toContain('Components must live on a card');
    expect(extraWrapper.find('[aria-label="Left"]').exists()).toBe(true);
    expect(extraWrapper.find('[aria-label="Middle"]').exists()).toBe(true);
    expect(extraWrapper.find('[aria-label="Stretch"]').exists()).toBe(true);
  });

  it('shows section width and background image controls', () => {
    const section = createCustomBlock(CUSTOM_SECTION);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: section },
      ...createDefaultMocks(),
    });
    expect(wrapper.text()).toContain('Section');
    expect(wrapper.text()).toContain('Each row can hold at most two sections');
    expect(wrapper.vm.propValue('width', 100)).toBe(100);
    expect(wrapper.vm.propValue('backgroundColor', '#d6ebec')).toBe('#d6ebec');
    wrapper.vm.patch({ width: 40 });
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ width: 40 });
  });

  it('lets width be cleared while typing, then clamps on commit', () => {
    const section = createCustomBlock(CUSTOM_SECTION);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: section, pairedSection: true },
      ...createDefaultMocks(),
    });

    wrapper.vm.onWidthDraft('');
    expect(wrapper.vm.widthFieldValue).toBe('');
    expect(wrapper.emitted('update-props')).toBeFalsy();

    wrapper.vm.onWidthDraft('10');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ width: 20 });
    wrapper.vm.commitWidth();
    expect(wrapper.emitted('update-props')[1][0]).toEqual({ width: 20 });

    wrapper.vm.onWidthDraft('90');
    expect(wrapper.emitted('update-props')[2][0]).toEqual({ width: 80 });
    wrapper.vm.commitWidth();
    expect(wrapper.emitted('update-props')[3][0]).toEqual({ width: 80 });
  });

  it('clamps a card width to 20–100 on commit', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: card },
      ...createDefaultMocks(),
    });
    wrapper.vm.onWidthDraft('10');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ width: 20 });
    wrapper.vm.commitWidth();
    expect(wrapper.emitted('update-props')[1][0]).toEqual({ width: 20 });
    wrapper.vm.onWidthDraft('140');
    expect(wrapper.emitted('update-props')[2][0]).toEqual({ width: 100 });
    wrapper.vm.commitWidth();
    expect(wrapper.emitted('update-props')[3][0]).toEqual({ width: 100 });
  });

  it('shows remove on the checkout-bearing page section', () => {
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: {
        selectedBlock: {
          id: 'sys-page-section',
          type: CUSTOM_SECTION,
          locked: true,
          props: { width: 100, backgroundColor: '#d6ebec' },
          children: [
            {
              id: CHECKOUT_CARD_ID,
              type: CUSTOM_CARD,
              locked: true,
              props: {},
            },
          ],
        },
      },
      ...createDefaultMocks(),
    });
    expect(wrapper.vm.canRemoveLayoutBlock).toBe(true);
  });

  it('shows a live width field and align icons for images', () => {
    const image = createCustomBlock(CUSTOM_IMAGE);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: image },
      ...createDefaultMocks(),
    });
    expect(wrapper.vm.showsContentWidth).toBe(true);
    expect(wrapper.find('[aria-label="Left"]').exists()).toBe(true);
    wrapper.vm.onWidthDraft('40');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({ width: 40 });
    wrapper.vm.patchAlign('left');
    expect(wrapper.emitted('update-props')[1][0]).toEqual({
      align: 'left',
      originLeft: null,
    });
  });

  it('sets stretch height to 100 and leaves stretch when height drops below 100', () => {
    const card = createCustomBlock(CUSTOM_CARD);
    const wrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: card },
      ...createDefaultMocks(),
    });
    expect(wrapper.vm.cardHeightFieldValue).toBe(50);
    wrapper.vm.patchVerticalAlign('stretch');
    expect(wrapper.emitted('update-props')[0][0]).toEqual({
      verticalAlign: 'stretch',
      minHeight: 100,
    });

    const stretched = createCustomBlock(CUSTOM_CARD);
    stretched.props.verticalAlign = 'stretch';
    stretched.props.minHeight = 0;
    const stretchWrapper = shallowMount(LandingPageDesignInspector, {
      props: { selectedBlock: stretched },
      ...createDefaultMocks(),
    });
    expect(stretchWrapper.vm.cardHeightFieldValue).toBe(100);
    stretchWrapper.vm.onCardHeight(80);
    expect(stretchWrapper.emitted('update-props')[0][0]).toEqual({
      minHeight: 80,
      verticalAlign: 'top',
    });
  });
});
