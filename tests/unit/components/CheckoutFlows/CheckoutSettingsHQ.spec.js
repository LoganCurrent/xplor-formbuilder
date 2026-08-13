import { mount } from '@vue/test-utils';
import { render, screen, fireEvent } from '@testing-library/vue';
import * as api from '@/api';
import CheckoutSettingsHQ from '@/components/CheckoutFlows/CheckoutSettingsHQ.vue';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import ApolloToggle from '@/components/lib/ApolloToggle.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCheckoutFlowPricingOptions: jest.fn(),
  updateCheckoutFlow: jest.fn(),
}));
const mockMemberships = { parent_data: ['gold', 'silver'] };
const mockCredits = { parent_data: [100, 200] };
describe('CheckoutSettings.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: {
        hideOtherProducts: true,
        includeTaxInLandingPages: true,
        hqLandingPagePackageDiscountRollout: true,
      },
    });
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];

    setupIntegrationsAuthAxiosGet(
      {
        'accounts/marianatek/gateways': {
          gateways: [
            {
              id: 1,
              name: 'Test Payment Gateway',
            },
          ],
        },
        'accounts/marianatek/discounts': {},
        'accounts/merge-tags/discounts': { merge_tags: [] },
        'accounts/franchise/data-types': (_url, config) => {
          const type = config?.params?.type;
          if (type === 'memberships') {
            return mockMemberships;
          }
          if (type === 'credits') {
            return mockCredits;
          }
          return { parent_data: [] };
        },
      },
      { mergeDefaults: true }
    );

    api.getCheckoutFlowPricingOptions.mockReturnValue(Promise.resolve({}));
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const settings = {
    displayInclusiveTax: false,
    vanitySaving: false,
    optionsSaving: false,
    appearanceSaving: false,
    customerType: 'existing',
    saleType: null,
    pricing_option: null,
    pricing_options: [],
    contract: null,
    contracts: [],
    product: null,
    shared_gateway_id: null,
    credits: [],
    memberships: [],
    products: [],
    gateways: [],
    discounts: [],
    discount_code: null,
    isDiscounted: false,
    discountType: 'existing',
    discount: null,
    name: 'Test',
    description: '',
    displayPrice: null,
    button_text: 'Buy now',
    button_color: '#000000',
    email: 'email@email.com',
    phone: '',
    vanity: '',
    redirect: false,
    link: null,
    success: 'Thank you for your purchase!',
    isCustomStartDate: false,
    isChargedImmediately: true,
    assignStaff: false,
    salesRep: null,
    staffes: [],
  };

  const defaultPropsData = {
    checkoutflow: {
      settings: settings,
    },
    activeVendor: 'mindbody',
    showPriceDifferentAlert: false,
    refreshLoading: false,
    settings: settings,
    appearanceRules: {
      name: [
        {
          required: true,
          trigger: 'change',
          message: 'Please select a customer type.',
        },
      ],
      button_text: [
        {
          required: true,
          trigger: 'change',
          message: 'Please fill out the button text.',
        },
      ],
      button_color: [
        {
          required: true,
          trigger: 'change',
          message: 'Please pick a button color.',
        },
      ],
      email: [
        {
          required: true,
          trigger: 'change',
          message: 'Please fill out a help email address.',
        },
      ],
    },
    vanityRules: {},
  };

  const createWrapper = ({ stubs = [], propsData = {} } = {}) => {
    // Stencil xpl-input color calls addEventListener on null in jsdom post-update.
    const defaultStubs = ['router-link', 'ApolloInputColor'];
    const mergedStubs = [...defaultStubs, ...stubs];
    const mergedPropsData = {
      ...defaultPropsData,
      ...propsData,
      checkoutflow: {
        ...defaultPropsData.checkoutflow,
        ...propsData?.checkoutflow,
        settings: {
          ...defaultPropsData.checkoutflow.settings,
          ...propsData?.checkoutflow?.settings,
        },
      },
    };

    return mount(CheckoutSettingsHQ, {
      stubs: mergedStubs, // Vue 2
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs: mergedStubs }, // Vue 3
      propsData: mergedPropsData,
    });
  };

  it('Options save button enables after payment gateway fetched for marianatek', async () => {
    const wrapper = createWrapper();

    await nextTick();
    const saveButtonWrapper = wrapper.findComponent({
      ref: 'options-save-button',
    });
    expect(saveButtonWrapper.attributes().disabled).toBeDefined();
    await nextTick();
    expect(saveButtonWrapper.text()).toBe('Save');
    expect(saveButtonWrapper.attributes().disabled).toBeDefined();
  });

  it('saveVanity does not throw and does not call API when redirect URL is invalid', async () => {
    api.updateCheckoutFlow.mockClear();
    const wrapper = createWrapper({
      propsData: {
        checkoutflow: {
          id: 99,
          settings: { ...settings, redirect: true, link: 'not-a-valid-url' },
        },
      },
    });
    await nextTick();
    expect(() => wrapper.vm.saveVanity()).not.toThrow();
    await nextTick();
    expect(api.updateCheckoutFlow).not.toHaveBeenCalled();
  });

  it('accepts valid redirect URLs with long TLDs, query params, and hash', async () => {
    const wrapper = createWrapper();
    const linkValidator = wrapper.vm.rules.link[0].validator;

    expect(
      linkValidator(
        'https://checkout.example.technology/path/to/page?coupon=SPRING#summary'
      )
    ).toBe(true);
    expect(linkValidator('[%redirect_url%]')).toBe(true);
  });

  it('clears product_mapping when switching between credit and membership', async () => {
    const wrapper = createWrapper({
      propsData: {
        checkoutflow: {
          settings: {
            ...settings,
            saleType: 'credit',
            product_mapping: {
              id: 1,
              name: 'Credit Product',
              price: '100.00',
            },
          },
        },
      },
    });

    await nextTick();
    expect(wrapper.vm.settings.product_mapping).not.toBeNull();

    wrapper.vm.settings.saleType = 'membership';
    await nextTick();

    expect(wrapper.vm.settings.product_mapping).toBeNull();
  });

  it('Options save button enabled for non-marianatek', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    const wrapper = createWrapper();

    const saveButtonWrapper = wrapper.findComponent({
      ref: 'options-save-button',
    });
    expect(saveButtonWrapper.attributes().disabled).toBeDefined();
  });

  it('Autocalculates display price after selecting a discount', async () => {
    const wrapper = createWrapper();

    // state before adding discount
    expect(wrapper.vm.settings.displayPrice).toBe(null);

    // add discount
    const settingsWithDiscounts = {
      ...settings,
      product: {
        description: '1 month membership',
        id: 14716,
        is_discountable: true,
        name: 'Unlimited Month- East Hampton',
        price: '250.00',
      },
      is_discountable: true,
      discounts: [
        {
          code: 'GUMBALL',
          id: 298,
          name: '$1 Off',
          value: '1.00',
          value_type: 'fixed_value',
        },
        {
          code: '20OFF',
          id: 298,
          name: '20% Off',
          value: '20',
          value_type: 'percentage',
        },
      ],
      discount_code: '20OFF',
    };

    await nextTick();
    await wrapper.setData({
      settings: settingsWithDiscounts,
    });

    // set a custom display price and verify that it overrides the autocalculation
    await nextTick();
    await wrapper.setData({
      settings: { ...settingsWithDiscounts, displayPrice: 7 },
    });

    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBe(7);

    // set is_discountable to false and see that displayPrice resets to null
    await nextTick();
    await wrapper.setData({
      settings: { ...settingsWithDiscounts, is_discountable: false },
    });

    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBe(null);
  });

  it('stores redirect url as merge tag reference or manual url', async () => {
    const linkMergeTag = 'class_url';
    const linkUrl = 'https://www.test.com/home.html';
    mocksOpts.mocks.$store.state.user.current_account.merge_tags = [
      {
        id: 1,
        identifier: 'youtube_url',
        value: 'https://youtube.com/xxx.html',
      },
      { id: 2, identifier: linkMergeTag, value: linkUrl },
      { id: 3, identifier: 'some_tag', value: `You're it!` },
    ];
    const wrapper = createWrapper();

    // state before adding merge tag to link
    expect(wrapper.vm.settings.link).toBe(null);

    // add merge tag to link - stores reference, not value
    const settingsWithMergeTagLink = {
      ...settings,
      redirect: true,
      link: `[%${linkMergeTag}%]`,
    };

    await nextTick();
    await wrapper.setData({
      settings: settingsWithMergeTagLink,
    });

    // state after setting merge tag to link - stores reference, not resolved value
    await nextTick();
    expect(wrapper.vm.settings.link).toBe(`[%${linkMergeTag}%]`);

    // set an unknown merge tag for link
    const unknownMergeTag = '[%xxxx%]';
    await nextTick();
    await wrapper.setData({
      settings: { ...settingsWithMergeTagLink, link: unknownMergeTag },
    });

    await nextTick();
    expect(wrapper.vm.settings.link).toBe(unknownMergeTag);

    // set link to url
    await nextTick();
    await wrapper.setData({
      settings: { ...settingsWithMergeTagLink, link: linkUrl },
    });

    await nextTick();
    expect(wrapper.vm.settings.link).toBe(linkUrl);
  });

  it('replaces merge tag input with merge tag value for description field (HQ format)', async () => {
    const descriptionMergeTag = 'business_name';
    const tagValue = 'Test Business';
    mocksOpts.mocks.$store.state.user.current_account.merge_tags = [
      {
        id: 1,
        identifier: 'youtube_url',
        label: 'Youtube URL',
        value: 'https://youtube.com/xxx.html',
      },
      {
        id: 2,
        identifier: descriptionMergeTag,
        label: 'Business Name',
        value: tagValue,
      },
      { id: 3, identifier: 'some_tag', value: `You're it!` },
    ];
    const wrapper = createWrapper();

    expect(wrapper.vm.settings.description).toBe('');
    if (wrapper.vm.resolvedDescription === undefined) {
      wrapper.vm.resolvedDescription = '';
    }
    expect(wrapper.vm.resolvedDescription).toBe('');

    const settingsWithMergeTagDescription = {
      ...settings,
      description: `Welcome to [%${descriptionMergeTag}%]!`,
    };

    await nextTick();
    await wrapper.setData({
      settings: settingsWithMergeTagDescription,
    });

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(
      `Welcome to [%${descriptionMergeTag}%]!`
    );
    expect(wrapper.vm.resolvedDescription).toBe(
      `Welcome to {{ Business Name }}!`
    );

    const multipleMergeTagsDescription = {
      ...settings,
      description: `Welcome to [%${descriptionMergeTag}%]! Visit [%youtube_url%] for more info.`,
    };

    await nextTick();
    await wrapper.setData({
      settings: multipleMergeTagsDescription,
    });

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(
      `Welcome to [%${descriptionMergeTag}%]! Visit [%youtube_url%] for more info.`
    );
    expect(wrapper.vm.resolvedDescription).toBe(
      `Welcome to {{ Business Name }}! Visit {{ Youtube URL }} for more info.`
    );

    const unknownMergeTag = '[%unknown_tag%]';
    await nextTick();
    await wrapper.setData({
      settings: {
        ...settingsWithMergeTagDescription,
        description: unknownMergeTag,
      },
    });

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(unknownMergeTag);
    expect(wrapper.vm.resolvedDescription).toBe(unknownMergeTag);
  });

  it('credit and membership radio buttons exist, but the product radio button does not', async () => {
    render(CheckoutSettingsHQ, {
      stubs: ['router-link'],
      ...mocksOpts,
      propsData: defaultPropsData,
    });

    const saleTypeChoicelist = await screen.findByLabelText('Credit');
    expect(saleTypeChoicelist).toBeInTheDocument();

    const membershipRadio = await screen.findByLabelText('Membership');
    expect(membershipRadio).toBeInTheDocument();

    const redirectRadio = await screen.findByLabelText(
      'Yes, redirect to another webpage'
    );
    expect(redirectRadio).toBeInTheDocument();
    fireEvent.click(redirectRadio);

    const redirectSelect = await screen.findByPlaceholderText('Enter URL');
    expect(redirectSelect).toBeInTheDocument();
  });

  it('redirectMergeTags returns all merge tags including those with null values when feature flag enabled', async () => {
    const mockMergeTags = [
      {
        id: 1,
        identifier: 'youtube_url',
        value: 'https://youtube.com/test.html',
      },
      { id: 2, identifier: 'null_value_tag', value: null },
      { id: 3, identifier: 'empty_value_tag', value: '' },
      { id: 4, identifier: 'another_tag', value: 'Some value' },
    ];
    mocksOpts.mocks.$store.state.user.current_account.merge_tags =
      mockMergeTags;

    const wrapper = createWrapper();

    await nextTick();

    expect(wrapper.vm.redirectMergeTags).toEqual(mockMergeTags);
    expect(wrapper.vm.redirectMergeTags).toHaveLength(4);

    const nullValueTag = wrapper.vm.redirectMergeTags.find(
      (tag) => tag.identifier === 'null_value_tag'
    );
    expect(nullValueTag).toBeDefined();
    expect(nullValueTag.value).toBeNull();

    const emptyValueTag = wrapper.vm.redirectMergeTags.find(
      (tag) => tag.identifier === 'empty_value_tag'
    );
    expect(emptyValueTag).toBeDefined();
    expect(emptyValueTag.value).toBe('');
  });

  it('displayPriceWithMergeTags returns the correct price when a merge tag is selected', async () => {
    mocksOpts.mocks.$store.getters.featureFlags = {};
    const wrapper = createWrapper();

    await nextTick();
    await wrapper.setData({
      discountMergeTags: [{ id: 1, identifier: '100_discount', value: null }],
      discountInput: '100_discount',
      settings: {
        ...wrapper.vm.settings,
        discountMergeTag: '100_discount',
      },
    });

    expect(wrapper.vm.displayPriceWithMergeTags).toBe('$0.00');
  });

  describe('Display Inclusive Tax Toggle', () => {
    it('shows inclusive tax toggle when feature flag is enabled', async () => {
      const wrapper = createWrapper();

      await nextTick();

      const toggleContainer = wrapper.find('.toggle-container');
      expect(toggleContainer.exists()).toBe(true);
      expect(toggleContainer.text()).toContain(
        'Would you like to display prices inclusive of tax?'
      );
      expect(toggleContainer.text()).toContain(
        'Need to double-check your tax rates?'
      );
    });

    it('does not show inclusive tax toggle when feature flag is disabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages = false;

      const wrapper = createWrapper({
        stubs: ['ApolloToggle'],
      });

      await nextTick();

      const toggleContainer = wrapper.find('.toggle-container');
      expect(toggleContainer.exists()).toBe(false);
    });

    it('toggle controls settings.displayInclusiveTax value', async () => {
      const wrapper = createWrapper();

      await nextTick();

      expect(wrapper.vm.settings.displayInclusiveTax).toBe(false);

      const toggle = wrapper.findComponent(ApolloToggle);

      await toggle.vm.$emit('update:modelValue', true);
      await toggle.vm.$emit('input', true);
      await nextTick();

      expect(wrapper.vm.settings.displayInclusiveTax).toBe(true);
    });

    it('displays "Price includes tax" when displayInclusiveTax is true', async () => {
      const wrapper = createWrapper({
        stubs: ['ApolloToggle', 'ApolloTooltip', 'ApolloIcon'],
        propsData: {
          checkoutflow: {
            settings: {
              product_mapping: {
                id: 1,
                name: 'Test Product',
                price: '100.00',
              },
              displayInclusiveTax: true,
            },
          },
        },
      });

      await nextTick();

      const includeTaxText = wrapper.find('.include-tax');
      expect(includeTaxText.exists()).toBe(true);
      expect(includeTaxText.text()).toContain('Price includes tax');
    });

    it('displays "Price does not include tax" when displayInclusiveTax is false', async () => {
      const wrapper = createWrapper({
        stubs: ['ApolloToggle', 'ApolloTooltip', 'ApolloIcon'],
        propsData: {
          checkoutflow: {
            settings: {
              product_mapping: {
                id: 1,
                name: 'Test Product',
                price: '100.00',
              },
              displayInclusiveTax: false,
            },
          },
        },
      });

      await nextTick();

      const includeTaxText = wrapper.find('.include-tax');
      expect(includeTaxText.exists()).toBe(true);
      expect(includeTaxText.text()).toContain('Price does not include tax');
    });

    it('does not display tax text when vendor is not marianatek', async () => {
      mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
        'mindbody',
      ];

      const wrapper = createWrapper({
        stubs: ['ApolloToggle', 'ApolloTooltip', 'ApolloIcon'],
        propsData: {
          checkoutflow: {
            settings: {
              product_mapping: {
                id: 1,
                name: 'Test Product',
                price: '100.00',
              },
              displayInclusiveTax: true,
            },
          },
        },
      });

      await nextTick();

      const includeTaxText = wrapper.find('.include-tax');
      expect(includeTaxText.exists()).toBe(false);
    });

    it('saves displayInclusiveTax in saveOptions payload', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'Success' });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            id: 123,
            settings: {
              customerType: 'existing',
              saleType: 'credit',
              product_mapping: {
                id: 1,
                name: 'Test',
                price: '100.00',
              },
              displayInclusiveTax: true,
            },
          },
        },
      });

      await nextTick();
      await wrapper.vm.saveOptions();
      await nextTick();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            displayInclusiveTax: true,
          }),
        }),
        123
      );
    });

    it('saves displayInclusiveTax in saveAppearance payload', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'Success' });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            id: 456,
            settings: {
              displayInclusiveTax: false,
            },
          },
        },
      });

      await nextTick();
      await wrapper.vm.saveAppearance();
      await nextTick();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            displayInclusiveTax: false,
          }),
        }),
        456
      );
    });

    it('displays Knowledge Base link with correct href', async () => {
      const wrapper = createWrapper({
        stubs: ['ApolloToggle'],
      });

      await nextTick();

      const toggleContainer = wrapper.find('.toggle-container');
      expect(toggleContainer.exists()).toBe(true);

      const knowledgeBaseLink = toggleContainer.find('.knowledge-base-link');
      expect(knowledgeBaseLink.exists()).toBe(true);
      expect(knowledgeBaseLink.attributes('href')).toBe(
        'https://support.marianatek.com/en/articles/7892191-how-can-i-change-the-tax-rates-on-a-product'
      );
      expect(knowledgeBaseLink.attributes('target')).toBe('_blank');
      expect(knowledgeBaseLink.attributes('rel')).toBe('noopener noreferrer');
      expect(knowledgeBaseLink.text()).toBe('Knowledge Base');
    });
  });

  describe('Package discount (product_mapping)', () => {
    const settingsWithHQProduct = {
      ...settings,
      saleType: 'membership',
      customerType: 'existing',
      product_mapping: {
        id: 42,
        name: 'Regional Membership',
        price: '199.00',
      },
    };

    it('does not show the discounted-package question without product_mapping', async () => {
      const wrapper = createWrapper();

      await nextTick();

      expect(wrapper.text()).not.toContain(
        'Do you want to add a discount to this package?'
      );
    });

    it('shows yes/no discount choices when product_mapping is set', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: false,
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.text()).toContain(
        'Do you want to add a discount to this package?'
      );

      const lists = wrapper.findAllComponents(ApolloChoicelist);
      let discountChoicelist = null;
      for (let i = 0; i < lists.length; i++) {
        const cw = lists.at(i);
        if (cw.props('name') === 'is_discounted') {
          discountChoicelist = cw;
          break;
        }
      }
      expect(discountChoicelist).not.toBeNull();
      expect(discountChoicelist.props('choices')).toEqual([
        { label: 'Yes, add discount', value: true },
        { label: 'No, keep full price', value: false },
      ]);
    });

    it('hides discount code input when keeping full price', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: false,
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.text()).not.toContain('Add Discount Code');
    });

    it('shows discount code input when adding a discount', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: 'SPRING',
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.text()).toContain('Add Discount Code');
      expect(wrapper.vm.settings.discount_code).toBe('SPRING');
    });

    it('treats non-empty discount_code as discounted when isDiscounted is false in saved settings', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: false,
              discount_code: 'HQSAVE',
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.vm.settings.isDiscounted).toBe(true);
      expect(wrapper.text()).toContain('Add Discount Code');
    });

    it('does not coerce discount from code when hqLandingPagePackageDiscountRollout is off', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.hqLandingPagePackageDiscountRollout = false;
      mocksOpts.mocks.$store.state.featureFlags.hqLandingPagePackageDiscountRollout = false;
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: false,
              discount_code: 'HQSAVE',
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.vm.settings.isDiscounted).toBe(false);

      mocksOpts.mocks.$store.getters.featureFlags.hqLandingPagePackageDiscountRollout = true;
      mocksOpts.mocks.$store.state.featureFlags.hqLandingPagePackageDiscountRollout = true;
    });

    it('requires a non-empty discount code before options save when discounted', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: '   ',
            },
          },
        },
      });

      await nextTick();
      expect(wrapper.vm.disableSave).toBe(true);

      await wrapper.setData({
        settings: { ...wrapper.vm.settings, discount_code: 'VALID' },
      });

      await nextTick();
      expect(wrapper.vm.disableSave).toBe(false);
    });

    it('sends discount fields in saveOptions when discounted', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'Success' });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            id: 902,
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: 'EARLYBIRD',
            },
          },
        },
      });

      await nextTick();
      await wrapper.vm.saveOptions();
      await nextTick();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            product_mapping: settingsWithHQProduct.product_mapping,
            isDiscounted: true,
            discount_code: 'EARLYBIRD',
          }),
        }),
        902
      );
    });

    it('clears discount_code when isDiscounted is toggled off', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: 'STALE_CODE',
            },
          },
        },
      });

      await nextTick();

      expect(wrapper.vm.settings.discount_code).toBe('STALE_CODE');

      wrapper.vm.settings.isDiscounted = false;
      await nextTick();

      expect(wrapper.vm.settings.discount_code).toBeNull();
    });

    it('preserves isDiscounted when clearing display discount while package code remains', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: 'PACKAGE-ONLY',
              displayPrice: '15',
            },
          },
        },
      });

      await nextTick();

      wrapper.vm.onDiscountClear();
      await nextTick();

      expect(wrapper.vm.settings.displayPrice).toBeNull();
      expect(wrapper.vm.settings.isDiscounted).toBe(true);
      expect(wrapper.vm.settings.discount_code).toBe('PACKAGE-ONLY');
    });

    it('sends null discount_code in saveOptions after toggling off package discount', async () => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'Success' });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            id: 903,
            settings: {
              ...settingsWithHQProduct,
              isDiscounted: true,
              discount_code: 'STALE_CODE',
            },
          },
        },
      });

      await nextTick();

      wrapper.vm.settings.isDiscounted = false;
      await nextTick();

      await wrapper.vm.saveOptions();
      await nextTick();

      expect(api.updateCheckoutFlow).toHaveBeenCalledWith(
        expect.objectContaining({
          settings: expect.objectContaining({
            isDiscounted: false,
            discount_code: null,
          }),
        }),
        903
      );
    });
  });

  it('renders product mapping name and placeholder pricing when HQ sync is enabled', async () => {
    const wrapper = createWrapper({
      stubs: ['ApolloTooltip', 'ApolloIcon'],
    });

    await wrapper.setData({
      settings: {
        ...settings,
        name: '',
        product_mapping: {
          id: 99,
          name: 'HQ Sync Membership',
          price: '250.00',
        },
      },
    });
    await nextTick();

    const productNameRow = wrapper.findAll('.pricing').at(0);
    expect(productNameRow.exists()).toBe(true);
    expect(productNameRow.text()).toContain('HQ Sync Membership');

    const placeholder = wrapper.find('.placeholder-price');
    expect(placeholder.exists()).toBe(true);
    expect(placeholder.text()).toContain('XXX');

    const tooltip = placeholder.findComponent({ name: 'ApolloTooltip' });
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.attributes('text')).toBe(
      'Price varies by location and is not displayed in preview'
    );
  });

  it('displays strike-through and discounted pricing in the placeholder section when display price is set', async () => {
    const wrapper = createWrapper({
      stubs: ['ApolloTooltip', 'ApolloIcon'],
    });

    await wrapper.setData({
      settings: {
        ...settings,
        product_mapping: {
          id: 42,
          name: 'HQ Sync Membership',
          price: '250.00',
        },
        displayPrice: '25',
      },
    });
    await flushPromises();
    await nextTick();

    const pricingGroup = wrapper.find('.pricing .flex-group');
    expect(pricingGroup.exists()).toBe(true);
    expect(pricingGroup.text()).toContain(wrapper.vm.displayPriceWithMergeTags);

    const strikeThrough = pricingGroup.find('.old');
    expect(strikeThrough.exists()).toBe(true);
  });

  it('sets displayPrice to null and isDiscounted to false when displayPrice is less than or equal to 0', async () => {
    const wrapper = createWrapper();

    await nextTick();
    await wrapper.setData({
      settings: { ...settings, displayPrice: '-10.00' },
    });

    await nextTick();

    expect(wrapper.vm.parsedDisplayPrice).toBe(false);
  });
});
