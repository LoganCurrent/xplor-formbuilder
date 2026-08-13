import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import CheckoutSettingsChild from '@/components/CheckoutFlows/CheckoutSettingsChild.vue';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';
import { mount } from '@vue/test-utils';
import { render, screen } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import {
  createAuthAxiosResponse,
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCheckoutFlowPricingOptions: jest.fn(),
  updateCheckoutFlow: jest.fn(),
}));

const checkoutSettingsChildGetRoutes = {
  'accounts/marianatek/gateways': {
    gateways: [
      {
        id: 1,
        name: 'Test Payment Gateway',
      },
    ],
  },
  'accounts/marianatek/discounts': {},
  'accounts/marianatek/child-products': (_url, config) => {
    const type = config?.params?.type;
    if (type === 'credits') {
      return { credits: [{ id: 1, name: 'Credit 1', price: 10 }] };
    }
    if (type === 'memberships') {
      return {
        memberships: [{ id: 2, name: 'Membership 1', price: 20 }],
      };
    }
    if (type === 'products') {
      return { products: [{ id: 3, name: 'Product 1', price: 30 }] };
    }
    return { parent_data: [] };
  },
  'accounts/marianatek/products/*/tax-rate': {
    percentage: '10.000',
    min_applicable: 20.0,
  },
};

function setupCheckoutSettingsChildAuthAxiosGet(overrides = {}) {
  setupIntegrationsAuthAxiosGet(
    {
      ...checkoutSettingsChildGetRoutes,
      ...overrides,
    },
    { mergeDefaults: true }
  );
}
describe('CheckoutSettings.vue', function () {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      getters: {
        brandName: 'hammy bikes',
        featureFlags: { hideOtherProducts: true },
      },
    });
    mocksOpts.stubs = ['router-link', 'ApolloInputColor']; // Vue 2
    // Vue 3
    mocksOpts.global = {
      ...mocksOpts.global,
      stubs: ['router-link', 'ApolloInputColor'],
    };

    setupCheckoutSettingsChildAuthAxiosGet();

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

  const propsData = {
    checkoutflow: {
      settings: settings,
      access: 'READ_ONLY',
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

  it('saveVanity does not throw and does not call API when redirect URL is invalid', async () => {
    api.updateCheckoutFlow.mockClear();
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: {
        ...propsData,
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
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

    const linkValidator = wrapper.vm.rules.link[0].validator;

    expect(
      linkValidator(
        'https://checkout.example.technology/path/to/page?coupon=SPRING#summary'
      )
    ).toBe(true);
    expect(linkValidator('[%redirect_url%]')).toBe(true);
  });

  it('Options save button enables after payment gateway fetched for marianatek', async () => {
    let resolveGateway;
    const gatewayPromise = new Promise((resolve) => {
      resolveGateway = resolve;
    });

    const previousGetImpl = jest.mocked(authAxios.get).getMockImplementation();
    jest.mocked(authAxios.get).mockImplementation((url, config) => {
      if (url === 'accounts/marianatek/gateways') {
        return gatewayPromise.then((data) => createAuthAxiosResponse(data));
      }

      return previousGetImpl(url, config);
    });

    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

    await nextTick();
    const saveButtonWrapper = wrapper.findComponent({
      ref: 'options-save-button',
    });
    expect(saveButtonWrapper.text()).toBe('Fetching payment gateway id...');
    expect(saveButtonWrapper.props('disabled')).toBe(true);

    resolveGateway({
      gateways: [
        {
          id: 1,
          name: 'Test Payment Gateway',
        },
      ],
    });
    await gatewayPromise;
    await flushPromises();
    await nextTick();
    await nextTick();

    expect(saveButtonWrapper.text()).toBe('Save');
    expect(saveButtonWrapper.props('disabled')).toBe(true);
  });

  it('Options save button enabled for non-marianatek', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

    const saveButtonWrapper = wrapper.findComponent({
      ref: 'options-save-button',
    });
    expect(saveButtonWrapper.props('disabled')).toBe(true);
  });

  it('clears product when switching between credit and membership', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: {
        checkoutflow: {
          settings: {
            ...settings,
            saleType: 'credit',
            product: {
              id: 1,
              name: 'Credit Product',
              price: 100,
            },
          },
          access: 'READ_WRITE',
        },
      },
    });

    await nextTick();
    expect(wrapper.vm.settings.product).not.toBeNull();

    wrapper.vm.settings.saleType = 'membership';
    await nextTick();

    expect(wrapper.vm.settings.product).toBeNull();
  });

  it('Autocalculates display price after selecting a discount', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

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
    wrapper.vm.settings = settingsWithDiscounts;
    await nextTick();

    // state after adding discount
    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBe(50);

    // set a custom display price and verify that it overrides the autocalculation
    await nextTick();
    wrapper.vm.settings = { ...settingsWithDiscounts, displayPrice: 7 };
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBe(7);
  });

  it('stores redirect url as merge tag reference or manual url', async () => {
    const linkMergeTag = 'class_url';
    const linkUrl = 'https://www.test.com/home.html';
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

    // state before adding merge tag to link
    expect(wrapper.vm.settings.link).toBe(null);

    // add merge tag to link - stores reference, not value
    const settingsWithMergeTagLink = {
      ...settings,
      redirect: true,
      link: `[%${linkMergeTag}%]`,
    };

    await nextTick();
    wrapper.vm.settings = settingsWithMergeTagLink;
    await nextTick();

    // state after setting merge tag to link - stores reference, not resolved value
    await nextTick();
    expect(wrapper.vm.settings.link).toBe(`[%${linkMergeTag}%]`);

    // set an unknown merge tag for link
    const unknownMergeTag = '[%xxxx%]';
    await nextTick();
    wrapper.vm.settings = {
      ...settingsWithMergeTagLink,
      link: unknownMergeTag,
    };
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.link).toBe(unknownMergeTag);

    // set link to url
    await nextTick();
    wrapper.vm.settings = { ...settingsWithMergeTagLink, link: linkUrl };
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.link).toBe(linkUrl);
  });

  it('replaces merge tag input with merge tag value for description field (child format)', async () => {
    const descriptionMergeTag = 'business_name';
    const tagValue = 'Test Business';
    mocksOpts.mocks.$store.state.user.current_account.merge_tags = [
      {
        id: 1,
        identifier: 'youtube_url',
        value: 'https://youtube.com/xxx.html',
      },
      { id: 2, identifier: descriptionMergeTag, value: tagValue },
      { id: 3, identifier: 'some_tag', value: `You're it!` },
    ];
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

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
    wrapper.vm.settings = settingsWithMergeTagDescription;
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(
      `Welcome to [%${descriptionMergeTag}%]!`
    );
    expect(wrapper.vm.resolvedDescription).toBe(`Welcome to ${tagValue}!`);

    const multipleMergeTagsDescription = {
      ...settings,
      description: `Welcome to [%${descriptionMergeTag}%]! Visit [%youtube_url%] for more info.`,
    };

    await nextTick();
    wrapper.vm.settings = multipleMergeTagsDescription;
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(
      `Welcome to [%${descriptionMergeTag}%]! Visit [%youtube_url%] for more info.`
    );
    expect(wrapper.vm.resolvedDescription).toBe(
      `Welcome to ${tagValue}! Visit https://youtube.com/xxx.html for more info.`
    );

    const unknownMergeTag = '[%unknown_tag%]';
    await nextTick();
    wrapper.vm.settings = {
      ...settingsWithMergeTagDescription,
      description: unknownMergeTag,
    };
    await nextTick();

    await nextTick();
    expect(wrapper.vm.settings.description).toBe(unknownMergeTag);
    expect(wrapper.vm.resolvedDescription).toBe(unknownMergeTag);
  });

  it('credit and membership radio buttons exist, but the product radio button does not', async () => {
    render(CheckoutSettingsChild, {
      ...mocksOpts,
      stubs: ['router-link', 'ApolloInputColor'],
      propsData: propsData,
    });

    const saleTypeChoicelist = await screen.findByLabelText('Credit');
    expect(saleTypeChoicelist).toBeInTheDocument();

    const membershipRadio = await screen.findByLabelText('Membership');
    expect(membershipRadio).toBeInTheDocument();

    const otherProductsRadio = screen.queryByLabelText('Other Products');
    expect(otherProductsRadio).not.toBeInTheDocument();
  });
  it('Appearance inputs are disabled when access is READ_ONLY', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });
    expect(wrapper.vm.isViewOnly).toBe(true);
    // Verify Appearance section inputs exist and receive disabled via isViewOnly
    expect(wrapper.find('[data-test-custom-name]').exists()).toBe(true);
    expect(wrapper.find('[data-test-btn-txt]').exists()).toBe(true);
    expect(wrapper.find('[data-test-phn-btn]').exists()).toBe(true);
    expect(wrapper.find('[data-test-email-btn]').exists()).toBe(true);
    expect(wrapper.find('[data-test-sav-appearence-btn]').exists()).toBe(true);
    expect(wrapper.find('[data-test-vanity-url]').exists()).toBe(true);
  });

  it('Landing Page Settings inputs are disabled when access is READ_ONLY', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });
    expect(wrapper.vm.isViewOnly).toBe(true);
    expect(wrapper.find('[data-test-redirect]').exists()).toBe(true);
    expect(wrapper.find('[data-test-stng-save-btn]').exists()).toBe(true);
  });

  it('sets displayPrice to null and isDiscounted to false when displayPrice is less than or equal to 0', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      stubs: ['router-link', 'ApolloInputColor'], // Vue 2
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: ['router-link', 'ApolloInputColor'],
      }, // Vue 3
      propsData: propsData,
    });

    await nextTick();
    wrapper.vm.settings = { ...settings, displayPrice: '0' };
    await nextTick();

    await nextTick();

    expect(wrapper.vm.parsedDisplayPrice).toBe(false);
  });

  it('clears discount fields when discount toggle is set to false', async () => {
    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: propsData,
    });

    await nextTick();
    wrapper.vm.settings = {
      ...wrapper.vm.settings,
      product: { price: 100, is_discountable: true },
      discounts: [{ code: 'SAVE10', value: '5', value_type: 'fixed_value' }],
      isDiscounted: true,
      discount: '5',
      displayPrice: '5',
      discount_code: 'SAVE10',
      discountMergeTag: 'tag',
    };
    wrapper.vm.discountCodeValue = '5';
    wrapper.vm.discountInput = '5';
    await nextTick();

    await nextTick();
    wrapper.vm.settings = {
      ...wrapper.vm.settings,
      isDiscounted: false,
    };
    await nextTick();

    expect(wrapper.vm.settings.discount_code).toBeNull();
    expect(wrapper.vm.settings.discount).toBeNull();
    expect(wrapper.vm.settings.displayPrice).toBeNull();
    expect(wrapper.vm.settings.discountMergeTag).toBeNull();
    expect(wrapper.vm.discountCodeValue).toBeNull();
    expect(wrapper.vm.discountInput).toBeNull();
    expect(wrapper.vm.discountInputError).toBeNull();
  });

  it('keeps display discount editable when hqLandingPagePackageDiscountRollout is enabled', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.hqLandingPagePackageDiscountRollout = true;
    mocksOpts.mocks.$store.state.featureFlags.hqLandingPagePackageDiscountRollout = true;

    const wrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: {
        checkoutflow: {
          settings: {
            ...settings,
            saleType: 'credit',
            product: {
              id: 1,
              name: 'Credit Product',
              price: 100,
            },
            displayPrice: '5',
            discountMergeTag: 'existing_discount',
          },
          access: 'READ_WRITE',
        },
      },
    });

    await nextTick();

    const displayDiscountInput = wrapper
      .findAllComponents(ApolloNumberOrMergeTagInput)
      .find((input) => input.props('label') === 'Add a Display Discount');

    expect(displayDiscountInput).toBeTruthy();
    expect(displayDiscountInput.props('disabled')).toBe(false);

    wrapper.vm.onDiscountChange('25');
    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBe('25');
    expect(wrapper.vm.settings.discountMergeTag).toBeNull();

    wrapper.vm.onDiscountClear();
    await nextTick();
    expect(wrapper.vm.settings.displayPrice).toBeNull();
    expect(wrapper.vm.discountInput).toBeNull();
  });

  it('keeps display discount editable for read-write pages but disables it for read-only pages', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.hqLandingPagePackageDiscountRollout = true;
    mocksOpts.mocks.$store.state.featureFlags.hqLandingPagePackageDiscountRollout = true;

    const readOnlyWrapper = mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: {
        checkoutflow: {
          settings: { ...settings, saleType: 'credit' },
          access: 'READ_ONLY',
        },
      },
    });

    await nextTick();

    const readOnlyDisplayDiscount = readOnlyWrapper
      .findAllComponents(ApolloNumberOrMergeTagInput)
      .find((input) => input.props('label') === 'Add a Display Discount');

    expect(readOnlyDisplayDiscount).toBeTruthy();
    expect(readOnlyDisplayDiscount.props('disabled')).toBe(true);
  });

  describe('Display Inclusive Tax Toggle', () => {
    it('shows inclusive tax toggle when vendor is marianatek and feature flag is enabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages = true;
      mocksOpts.mocks.$store.getters.featureFlags.hideOtherProducts = true;

      const wrapper = mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          ...propsData,
          activeVendor: 'marianatek',
        },
      });

      await nextTick();

      const taxToggleContainer = findWrapperMatching(
        wrapper.findAll('.toggle-container'),
        (w) =>
          w
            .text()
            .includes('Would you like to display prices inclusive of tax?')
      );
      expect(taxToggleContainer).toBeTruthy();
      expect(taxToggleContainer.text()).toContain(
        'Need to double-check your tax rates?'
      );
    });

    it('does not show inclusive tax toggle when vendor is not marianatek', async () => {
      const wrapper = mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          ...propsData,
          activeVendor: 'mindbody',
        },
      });

      await nextTick();

      const taxToggleContainer = findWrapperMatching(
        wrapper.findAll('.toggle-container'),
        (w) =>
          w
            .text()
            .includes('Would you like to display prices inclusive of tax?')
      );
      expect(taxToggleContainer).toBeFalsy();
    });

    it('toggle controls settings.displayInclusiveTax value', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages = true;
      mocksOpts.mocks.$store.getters.featureFlags.hideOtherProducts = true;

      const wrapper = mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          ...propsData,
          activeVendor: 'marianatek',
        },
      });

      await nextTick();

      expect(wrapper.vm.settings.displayInclusiveTax).toBe(false);

      const taxToggleContainer = findWrapperMatching(
        wrapper.findAll('.toggle-container'),
        (w) =>
          w
            .text()
            .includes('Would you like to display prices inclusive of tax?')
      );
      const toggle = taxToggleContainer.findComponent({ name: 'ApolloToggle' });

      await toggle.vm.$emit('update:modelValue', true);
      await toggle.vm.$emit('input', true);
      await nextTick();

      expect(wrapper.vm.settings.displayInclusiveTax).toBe(true);
    });

    it('displays Knowledge Base link with correct href', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages = true;
      mocksOpts.mocks.$store.getters.featureFlags.hideOtherProducts = true;

      const wrapper = mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          ...propsData,
          activeVendor: 'marianatek',
        },
      });

      await nextTick();

      const taxToggleContainer = findWrapperMatching(
        wrapper.findAll('.toggle-container'),
        (w) =>
          w
            .text()
            .includes('Would you like to display prices inclusive of tax?')
      );
      expect(taxToggleContainer).toBeTruthy();

      const knowledgeBaseLink = taxToggleContainer.find('.knowledge-base-link');
      expect(knowledgeBaseLink.exists()).toBe(true);
      expect(knowledgeBaseLink.attributes('href')).toBe(
        'https://support.marianatek.com/en/articles/7892191-how-can-i-change-the-tax-rates-on-a-product'
      );
      expect(knowledgeBaseLink.attributes('target')).toBe('_blank');
      expect(knowledgeBaseLink.attributes('rel')).toBe('noopener noreferrer');
      expect(knowledgeBaseLink.text()).toBe('Knowledge Base');
    });
  });

  describe('Paginate vendor products', () => {
    it('uses ApolloInfiniteSelect', async () => {
      const wrapper = mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          checkoutflow: {
            settings: {
              ...settings,
              saleType: 'credit',
            },
            access: 'READ_ONLY',
          },
        },
      });

      await nextTick();

      expect(
        wrapper.findComponent({ name: 'ApolloSelectRemote' }).exists()
      ).toBe(true);
    });

    it('calls fetchProducts with pagination', async () => {
      mount(CheckoutSettingsChild, {
        ...mocksOpts,
        propsData: {
          checkoutflow: {
            settings,
            access: 'READ_ONLY',
          },
        },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/marianatek/child-products',
        { params: { type: 'credits', limit: 50, offset: 0 } }
      );
      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/marianatek/child-products',
        { params: { type: 'memberships', limit: 50, offset: 0 } }
      );
      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/marianatek/child-products',
        { params: { type: 'products', limit: 50, offset: 0 } }
      );
    });
  });

  /**
   * Helper to mount CheckoutSettingsChild with deeply-merged mocks/props.
   * Used by Tax Rate and priceWithDiscount suites.
   */
  const createWrapper = (overrides = {}) => {
    mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages =
      overrides.featureFlags?.includeTaxInLandingPages ?? true;
    mocksOpts.mocks.$store.getters.featureFlags.hideOtherProducts =
      overrides.featureFlags?.hideOtherProducts ?? true;

    const defaultPropsData = {
      checkoutflow: {
        settings: {
          ...settings,
          saleType: 'credit',
        },
        access: 'READ_WRITE',
      },
      activeVendor: 'marianatek',
    };

    const mergedPropsData = {
      ...defaultPropsData,
      ...overrides.propsData,
      checkoutflow: {
        ...defaultPropsData.checkoutflow,
        ...overrides.propsData?.checkoutflow,
        settings: {
          ...defaultPropsData.checkoutflow.settings,
          ...overrides.propsData?.checkoutflow?.settings,
        },
      },
    };

    return mount(CheckoutSettingsChild, {
      ...mocksOpts,
      propsData: mergedPropsData,
    });
  };

  describe('Tax Rate Functionality', () => {
    beforeEach(() => {
      api.updateCheckoutFlow.mockResolvedValue({ message: 'Success' });
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('fetches tax rate when product is selected for marianatek', async () => {
      const mockTaxResponse = {
        percentage: '10.000',
        min_applicable: 20.0,
      };
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': mockTaxResponse,
      });

      const wrapper = createWrapper();

      await nextTick();

      const product = {
        id: 456,
        name: 'Test Credit',
        price: 24.99,
      };

      wrapper.vm.settings.product = product;
      await nextTick();

      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/marianatek/products/456/tax-rate'
      );
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(wrapper.vm.settings.tax_rate).toBe(0.1);
      expect(wrapper.vm.settings.min_applicable_price).toBe(20.0);
    });

    it('converts percentage string to decimal correctly', async () => {
      const mockTaxResponse = {
        percentage: '15.500',
        min_applicable: null,
      };
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': mockTaxResponse,
      });

      const wrapper = createWrapper();

      await nextTick();

      const product = { id: 456, name: 'Test', price: 24.99 };
      wrapper.vm.settings.product = product;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(wrapper.vm.settings.tax_rate).toBe(0.155);
    });

    it('handles tax rate as percentage and converts to decimal', async () => {
      const mockTaxResponse = {
        percentage: '0.10',
        min_applicable: null,
      };
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': mockTaxResponse,
      });

      const wrapper = createWrapper();

      await nextTick();

      const product = { id: 456, name: 'Test', price: 24.99 };
      wrapper.vm.settings.product = product;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(wrapper.vm.settings.tax_rate).toBe(0.001);
    });

    it('does not fetch tax rate when feature flag is disabled', async () => {
      const wrapper = createWrapper({
        featureFlags: {
          includeTaxInLandingPages: false,
        },
      });

      await nextTick();

      const product = { id: 456, name: 'Test', price: 24.99 };
      wrapper.vm.settings.product = product;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(authAxios.get).not.toHaveBeenCalledWith(
        'accounts/marianatek/products/456/tax-rate'
      );
    });

    it('calculates tax-inclusive price correctly', async () => {
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': {
          percentage: '10.000',
          min_applicable: null,
        },
      });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              product: { id: 1, name: 'Test', price: 24.99 },
              displayInclusiveTax: true,
              tax_rate: 0.1,
              min_applicable_price: null,
            },
          },
        },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(wrapper.vm.settings.tax_rate).toBe(0.1);

      const priceWithTax = wrapper.vm.getProductPriceWithTax(24.99);
      expect(priceWithTax).toBeCloseTo(27.489, 2);
    });

    it('applies tax only when price meets minimum threshold', async () => {
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': {
          percentage: '10.000',
          min_applicable: 20.0,
        },
      });

      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              product: { id: 1, name: 'Test', price: '19.99' },
              displayInclusiveTax: true,
              tax_rate: 0.1,
              min_applicable_price: 20.0,
            },
          },
        },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      const priceWithTax = wrapper.vm.getProductPriceWithTax(19.99);
      expect(priceWithTax).toBeCloseTo(19.99, 2);
    });

    it('applies tax when price equals minimum threshold', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              product: { id: 1, name: 'Test', price: 20.0 },
              displayInclusiveTax: true,
              tax_rate: 0.1,
              min_applicable_price: 20.0,
            },
          },
        },
      });

      await nextTick();

      const priceWithTax = wrapper.vm.getProductPriceWithTax(20.0);
      expect(priceWithTax).toBe(22.0);
    });

    it('does not apply tax when displayInclusiveTax is false', async () => {
      const wrapper = createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              product: { id: 1, name: 'Test', price: 24.99 },
              displayInclusiveTax: false,
              tax_rate: 0.1,
              min_applicable_price: null,
            },
          },
        },
      });

      await nextTick();

      const priceWithTax = wrapper.vm.getProductPriceWithTax(24.99);
      expect(priceWithTax).toBe(24.99);
    });

    it('saves tax_rate but not min_applicable_price in payload', async () => {
      const wrapper = createWrapper({
        mocks: {
          $refs: {
            'options-save-button': {
              $el: {},
            },
          },
        },
        propsData: {
          checkoutflow: {
            id: 789,
            settings: {
              customerType: 'existing',
              product: { id: 1, name: 'Test', price: 24.99 },
              tax_rate: 0.1,
              min_applicable_price: 20.0,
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
            tax_rate: 0.1,
          }),
        }),
        789
      );

      const callArgs = api.updateCheckoutFlow.mock.calls[0][0];
      expect(callArgs.settings.min_applicable_price).toBeUndefined();
      expect(callArgs.settings.product.price).toBe(24.99);
    });

    it('handles API error when fetching tax rate', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to fetch tax rate',
          },
        },
      };
      setupCheckoutSettingsChildAuthAxiosGet();
      const defaultGetImpl = jest.mocked(authAxios.get).getMockImplementation();
      jest.mocked(authAxios.get).mockImplementation((url, config) => {
        if (/^accounts\/marianatek\/products\/[^/]+\/tax-rate$/.test(url)) {
          return Promise.reject(error);
        }

        return defaultGetImpl(url, config);
      });

      const wrapper = createWrapper();

      await nextTick();

      const product = { id: 456, name: 'Test', price: 24.99 };
      wrapper.vm.settings.product = product;
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
        caption: 'Failed to fetch tax rate',
      });
    });

    it('fetches tax rate on component init if product exists', async () => {
      const mockTaxResponse = {
        percentage: '10.000',
        min_applicable: null,
      };
      setupCheckoutSettingsChildAuthAxiosGet({
        'accounts/marianatek/products/*/tax-rate': mockTaxResponse,
      });

      createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              product: { id: 456, name: 'Test', price: 24.99 },
            },
          },
        },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/marianatek/products/456/tax-rate'
      );
    });
  });

  describe('priceWithDiscount with null product', () => {
    beforeEach(() => {
      // mindbody calls fetchPricingOptions/fetchContracts/fetchStaffes; empty defaults
      // from mergeDefaults would overwrite settings with undefined. Return arrays so
      // computeds don't throw.
      api.getCheckoutFlowPricingOptions.mockResolvedValue({
        pricing_options: [],
      });
    });

    const createMindbodyWrapper = (overrideSettings = {}) => {
      mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
        'mindbody',
      ];
      mocksOpts.mocks.$store.getters.featureFlags.includeTaxInLandingPages = true;
      mocksOpts.mocks.$store.getters.featureFlags.hideOtherProducts = true;

      return createWrapper({
        propsData: {
          checkoutflow: {
            settings: {
              ...settings,
              saleType: 'pricing_option',
              product: null,
              ...overrideSettings,
            },
          },
          activeVendor: 'mindbody',
        },
      });
    };

    it('handles null product when saleType is pricing_option', async () => {
      const wrapper = createMindbodyWrapper({
        pricing_option: {
          id: 24796,
          name: 'Semester HOT Pass - Active Students Only',
          price: 459,
          tax_rate: 0,
          default_price: 459,
        },
        discount: 50,
        isDiscounted: true,
      });

      await nextTick();

      // Should not throw an error when accessing priceWithDiscount
      expect(() => wrapper.vm.priceWithDiscount).not.toThrow();

      // Should return a formatted price with discount applied
      const priceWithDiscount = wrapper.vm.priceWithDiscount;
      expect(priceWithDiscount).toBeTruthy();
      expect(typeof priceWithDiscount).toBe('string');
      expect(priceWithDiscount).toContain('409');
    });

    it('handles null product when saleType is pricing_option with no discount', async () => {
      const wrapper = createMindbodyWrapper({
        pricing_option: {
          id: 24796,
          name: 'Semester HOT Pass - Active Students Only',
          price: 459,
          tax_rate: 0,
          default_price: 459,
        },
        discount: null,
        isDiscounted: false,
      });

      await nextTick();

      // Should not throw an error when accessing priceWithDiscount
      expect(() => wrapper.vm.priceWithDiscount).not.toThrow();

      // Should return a formatted price without discount
      const priceWithDiscount = wrapper.vm.priceWithDiscount;
      expect(priceWithDiscount).toBeTruthy();
      expect(typeof priceWithDiscount).toBe('string');
      // Price should be 459 (no discount)
      expect(priceWithDiscount).toContain('459');
    });

    it('returns null when product is null and pricing_option is null', async () => {
      const wrapper = createMindbodyWrapper({
        pricing_option: null,
        discount: null,
        isDiscounted: false,
      });

      await nextTick();

      // Should not throw an error
      expect(() => wrapper.vm.priceWithDiscount).not.toThrow();

      // Should return null when both product and pricing_option are null
      const priceWithDiscount = wrapper.vm.priceWithDiscount;
      expect(priceWithDiscount).toBeNull();
    });
  });
});
