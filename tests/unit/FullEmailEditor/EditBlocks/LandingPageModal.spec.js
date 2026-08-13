import { mount } from '@vue/test-utils';
import { fireEvent, waitFor } from '@testing-library/vue';
import LandingPageModal from '@/components/FullEmailEditor/EditBlocks/LandingPageModal';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('LandingPageModal.vue', () => {
  let mocksOpts;
  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const renderWrapper = (propsData) => {
    return mount(LandingPageModal, {
      ...mocksOpts,
      propsData,
    });
  };
  it('Renders properly with MT as active vendor, step 1, check create new button is hidden, click to next step', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];

    const wrapper = renderWrapper({
      name: 'bagel',
      type: 'new',
      landing_page: null,
      landing_pages: [
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
      ],
      steps: {
        one: true,
        two: false,
        three: false,
        four: false,
      },
    });

    // Check theres no back button
    expect(wrapper.find('[data-test-back-button]').exists()).toBe(false);
    expect(wrapper.find('[data-test-new-landing-radio]').exists()).toBe(false);
    expect(wrapper.find('[data-test-header]').exists()).toBe(true);
    expect(wrapper.find('[data-test-close-button]').exists()).toBe(true);
    expect(wrapper.vm.type).toBe('existing');
    expect(wrapper.find('[data-test-existing-step-2-header]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-existing-step-2-label]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-existing-step-2-landing-select]').exists()
    ).toBe(true);
  });
  it('Renders properly with MBO as active vendor, step 1, click to next step, step 2', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];

    const wrapper = renderWrapper({
      name: 'bagel',
      landing_page: null,
      landing_pages: [
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
      ],
      steps: {
        one: false,
        two: false,
        three: false,
        four: false,
      },
    });

    // Check step 1 elements
    expect(wrapper.find('[data-test-header]').exists()).toBe(true);
    expect(wrapper.find('[data-test-close-button]').exists()).toBe(true);
    expect(wrapper.vm.type).toBe('new');
    // Proceed to step 2
    const nextButton = wrapper.find('[data-test-new-next-button]');
    await nextButton.trigger('click');
    expect(wrapper.find('[data-test-back-button]').exists()).toBe(true);
    expect(wrapper.find('[data-test-new-step-2-header]').exists()).toBe(true);
    // ApolloChoicelist (xpl-choicelist) options are in shadow DOM; assert by choices
    expect(wrapper.find('[data-test-new-step-2-sale-type]').exists()).toBe(
      true
    );
    const choicelist = await waitFor(() => {
      const el = wrapper
        .find('[data-test-new-step-2-sale-type]')
        .element.querySelector('xpl-choicelist');
      expect(el).toBeTruthy();
      expect(el.choices).toHaveLength(2);
      expect(el.choices.map((c) => c.label)).toEqual([
        'Pricing Option',
        'Contract',
      ]);
      return el;
    });
    expect(choicelist).toBeTruthy();
  });

  it('Renders properly with MBO as active vendor, step 1, click to next step, step 2, click to next step 3 mock inputs, proceed to step 4', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    const wrapper = renderWrapper({
      name: 'bagel',
      landing_page: null,
      landing_pages: [
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
      ],
      steps: {
        one: false,
        two: false,
        three: false,
        four: false,
      },
      settings: {
        pricing_options: [
          {
            id: 100011,
            name: '10 Class Pack',
            price: 100,
            default_price: 100,
            tax_rate: 0,
          },
          {
            id: 100004,
            name: 'Buddy Pass',
            price: 15,
            default_price: 15,
            tax_rate: 0,
          },
          {
            id: 100007,
            name: 'New Client 10 Day Unlimited',
            price: 30,
            default_price: 30,
            tax_rate: 0,
          },
        ],
      },
      pricing_option: {},
    });

    // Mock inputs for step 1 proceed to step 2
    const nextButton = wrapper.find('[data-test-new-next-button]');
    await nextButton.trigger('click');
    await nextTick();
    // Select Pricing Option via xpl-choicelist (labels are in shadow DOM)
    const saleTypeChoicelist = await waitFor(() => {
      const el = wrapper
        .find('[data-test-new-step-2-sale-type]')
        .element.querySelector('xpl-choicelist');
      expect(el).toBeTruthy();
      return el;
    });
    fireEvent(
      saleTypeChoicelist,
      new CustomEvent('choicelistValueChange', { detail: 'pricing_option' })
    );
    await nextTick();
    expect(wrapper.vm.settings.saleType).toBe('pricing_option');
    const nextButton2 = wrapper.find('[data-test-new-next-button]');
    await nextButton2.trigger('click');
    wrapper.vm.settings = {
      ...wrapper.vm.settings,
      pricing_option: {
        id: 100011,
        name: '10 Class Pack',
        price: 100,
        default_price: 100,
        tax_rate: 0,
      },
    };
    await nextTick();
    expect(wrapper.vm.settings.pricing_option.id).toBe(100011);
  });
  it('Renders properly with MBO as active vendor, step 1, click to next step, step 2, click to next step 3 next to step 4, mock inputs, proceed to step 5', async () => {
    mocksOpts.mocks.$store.state.user.current_account = {
      active_vendors: ['mindbody'],
      currency: 'USD',
      account_emails_metadata: {
        subdomain: 'https://rudabaga.moon/',
      },
    };
    const wrapper = renderWrapper({
      name: 'bagel',
      landing_page: null,
      landing_pages: [
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
      ],
      steps: {
        one: false,
        two: false,
        three: false,
        four: false,
      },
      settings: {
        pricing_options: [
          {
            id: 100011,
            name: '10 Class Pack',
            price: 100,
            default_price: 100,
            tax_rate: 0,
          },
          {
            id: 100004,
            name: 'Buddy Pass',
            price: 15,
            default_price: 15,
            tax_rate: 0,
          },
          {
            id: 100007,
            name: 'New Client 10 Day Unlimited',
            price: 30,
            default_price: 30,
            tax_rate: 0,
          },
        ],
        isDiscounted: false,
      },
      pricing_option: {},
    });

    const nextButton = wrapper.find('[data-test-new-next-button]');
    await nextButton.trigger('click');
    await nextTick();
    // Select Pricing Option via xpl-choicelist (labels are in shadow DOM)
    const saleTypeChoicelist = await waitFor(() => {
      const el = wrapper
        .find('[data-test-new-step-2-sale-type]')
        .element.querySelector('xpl-choicelist');
      expect(el).toBeTruthy();
      return el;
    });
    fireEvent(
      saleTypeChoicelist,
      new CustomEvent('choicelistValueChange', { detail: 'pricing_option' })
    );
    await nextTick();
    expect(wrapper.vm.settings.saleType).toBe('pricing_option');
    const nextButton2 = wrapper.find('[data-test-new-next-button]');
    await nextButton2.trigger('click');
    // Mock inputs for step 3 proceed to step 4
    wrapper.vm.settings = {
      ...wrapper.vm.settings,
      pricing_option: {
        id: 100011,
        name: '10 Class Pack',
        price: 100,
        default_price: 100,
        tax_rate: 0,
      },
    };
    await nextTick();
    expect(wrapper.vm.settings.pricing_option.id).toBe(100011);
    const nextButton3 = wrapper.find('[data-test-new-next-button]');
    await nextButton3.trigger('click');
    // Mock inputs for step 4 proceed to step 5
    const customName = wrapper.find('[data-test-new-step-4-name-input]');
    expect(customName.exists()).toBe(true);
    const previewCustomName = wrapper.find(
      '[data-test-new-step-4-preview-name]'
    );
    expect(previewCustomName.exists()).toBe(true);
    const customDescription = wrapper.find(
      '[data-test-new-step-4-description-input]'
    );
    expect(customDescription.exists()).toBe(true);
    const previewCustomDescription = wrapper.find(
      '[data-test-new-step-4-preview-description]'
    );
    expect(previewCustomDescription.exists()).toBe(true);

    const customButton = wrapper.find('[data-test-new-step-4-button]');
    expect(customButton.exists()).toBe(true);
    const previewCustomButton = wrapper.find(
      '[data-test-new-step-4-preview-button]'
    );
    expect(previewCustomButton.exists()).toBe(true);

    const colorPickButton = wrapper.find('[data-test-new-step-4-button-color]');
    colorPickButton.element.dispatchEvent(
      new CustomEvent('valueChange', { detail: '#1976d2' })
    );
    await nextTick();
    const nextButton4 = wrapper.find('[data-test-new-next-button]');
    await nextButton4.trigger('click');
    expect(wrapper.vm.steps.four).toBe(true);
  });

  it('Renders properly with MBO as active vendor, step 1, click to next step, step 2, click to next step 3 next to step 4, mock inputs, proceed to step 5, mock some inputs', async () => {
    mocksOpts.mocks.$store.state.user.current_account = {
      active_vendors: ['mindbody'],
      currency: 'USD',
      account_emails_metadata: {
        subdomain: 'https://rudabaga.moon/',
      },
    };
    const wrapper = renderWrapper({
      name: 'bagel',
      landing_page: null,
      landing_pages: [
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
        {
          id: 23836,
          uuid: '87550485-01e6-4ab1-9a05-e4fccbe2b6d7',
          name: 'insights test',
          published: 1,
          created_at: '2021-10-28 13:04:43',
          updated_at: '2021-11-02 18:32:21',
          purchases: 1,
          url: 'https://taurfit.brandbot-checkout.com/insights-test-rpv',
          amount: 0,
        },
      ],
      steps: {
        one: false,
        two: false,
        three: false,
        four: false,
      },
      settings: {
        pricing_options: [
          {
            id: 100011,
            name: '10 Class Pack',
            price: 100,
            default_price: 100,
            tax_rate: 0,
          },
          {
            id: 100004,
            name: 'Buddy Pass',
            price: 15,
            default_price: 15,
            tax_rate: 0,
          },
          {
            id: 100007,
            name: 'New Client 10 Day Unlimited',
            price: 30,
            default_price: 30,
            tax_rate: 0,
          },
        ],
        isDiscounted: false,
      },
      pricing_option: {},
    });

    // Mock inputs for step 1 proceed to step 2
    const nextButton = wrapper.find('[data-test-new-next-button]');
    await nextButton.trigger('click');
    await nextTick();
    // Select Pricing Option via xpl-choicelist (labels are in shadow DOM)
    const saleTypeChoicelist = await waitFor(() => {
      const el = wrapper
        .find('[data-test-new-step-2-sale-type]')
        .element.querySelector('xpl-choicelist');
      expect(el).toBeTruthy();
      return el;
    });
    fireEvent(
      saleTypeChoicelist,
      new CustomEvent('choicelistValueChange', { detail: 'pricing_option' })
    );
    await nextTick();
    expect(wrapper.vm.settings.saleType).toBe('pricing_option');
    const nextButton2 = wrapper.find('[data-test-new-next-button]');
    await nextButton2.trigger('click');
    // Mock inputs for step 3 proceed to step 4
    wrapper.vm.settings = {
      ...wrapper.vm.settings,
      pricing_option: {
        id: 100011,
        name: '10 Class Pack',
        price: 100,
        default_price: 100,
        tax_rate: 0,
      },
    };
    await nextTick();
    expect(wrapper.vm.settings.pricing_option.id).toBe(100011);
    const nextButton3 = wrapper.find('[data-test-new-next-button]');
    await nextButton3.trigger('click');
    // Mock inputs for step 4 proceed to step 5
    const customName = wrapper.find('[data-test-new-step-4-name-input]');
    expect(customName.exists()).toBe(true);
    const previewCustomName = wrapper.find(
      '[data-test-new-step-4-preview-name]'
    );
    expect(previewCustomName.exists()).toBe(true);
    const customDescription = wrapper.find(
      '[data-test-new-step-4-description-input]'
    );
    expect(customDescription.exists()).toBe(true);
    const previewCustomDescription = wrapper.find(
      '[data-test-new-step-4-preview-description]'
    );
    expect(previewCustomDescription.exists()).toBe(true);

    const customButton = wrapper.find('[data-test-new-step-4-button]');
    expect(customButton.exists()).toBe(true);
    const previewCustomButton = wrapper.find(
      '[data-test-new-step-4-preview-button]'
    );
    expect(previewCustomButton.exists()).toBe(true);

    const colorPickButton = wrapper.find('[data-test-new-step-4-button-color]');
    colorPickButton.element.dispatchEvent(
      new CustomEvent('valueChange', { detail: '#1976d2' })
    );
    await nextTick();
    const nextButton4 = wrapper.find('[data-test-new-next-button]');
    await nextButton4.trigger('click');

    // Set the subdomain
    const subdomain = wrapper.find('[data-test-new-step-5-subdomain]');
    expect(subdomain.exists()).toBe(true);
  });
});
