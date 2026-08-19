import { shallowMount } from '@vue/test-utils';
import LandingPageDesignInspector from '@/components/CheckoutFlows/LandingPageDesignInspector.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { createCustomBlock, CUSTOM_BUTTON, CUSTOM_HEADING } from '@/utils/landingPageLayout';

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
    expect(wrapper.vm.propValue('align', 'center')).toBe('center');
    expect(wrapper.vm.alignChoices.map((item) => item.value)).toEqual([
      'left',
      'center',
      'right',
    ]);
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
    expect(wrapper.vm.systemFontSize).toBe(18);
    expect(wrapper.vm.propValue('align', 'center')).toBe('center');
    expect(wrapper.vm.alignChoices).toHaveLength(3);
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

  it('hides align for Buy now + footer and shows button colour', () => {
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
    expect(wrapper.vm.showsSystemAlign).toBe(false);
    expect(wrapper.vm.isCheckoutPackage).toBe(true);
    expect(wrapper.text()).not.toContain('Align');
    expect(wrapper.vm.settingValue('button_color', '#00152A')).toBe('#112233');
    wrapper.vm.patchSetting('button_color', '#ff0000');
    expect(wrapper.emitted('update-setting')[0][0]).toEqual({
      key: 'button_color',
      value: '#ff0000',
    });
  });
});
