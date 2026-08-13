import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import MadeAPurchaseMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/MadeAPurchaseMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('MadeAPurchaseMT.vue', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'made-a-purhcase-uuid',
      name: 'Made a purchase',
      description: '',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/products': {
        products: [{ id: '1', name: 'Monthly Premium Membership' }],
      },
      'accounts/marianatek/product-classes': {
        product_classes: [{ id: 5283, name: 'Equipment' }],
      },
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () =>
    render(MadeAPurchaseMT, {
      props: defaultProps,
      ...createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      }),
    });

  const selectRelativeTime = async () => {
    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);
    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();
    const atLeast = await screen.findByLabelText('At least');
    fireEvent.click(atLeast);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  };

  describe('Enabled Save button', () => {
    it('Renders enabled Save Condition button only when timeframe is selected with preselected Any purchase and does(not) have purchase', async () => {
      renderComponent();

      const hasPurchased = await screen.findByLabelText('Has Purchased');
      expect(hasPurchased).toBeChecked();
      const anyPurchase = await screen.findByLabelText('Any purchase');
      expect(anyPurchase).toBeChecked();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeDisabled();

      await selectRelativeTime();

      const staticTimeFrame = await screen.findByLabelText('Static time frame');
      fireEvent.click(staticTimeFrame);

      const allTime = await screen.findByLabelText('All time');
      fireEvent.click(allTime);
      await waitFor(() => expect(saveBtn).not.toBeDisabled());

      const hasNotPurchased = await screen.findByLabelText('Has Not Purchased');
      fireEvent.click(hasNotPurchased);
      await waitFor(() => expect(saveBtn).not.toBeDisabled());
    });

    it('Renders enabled Save Condition button when all information for specific purchase are selected', async () => {
      renderComponent();
      await selectRelativeTime();

      const specificPurchase = await screen.findByLabelText(
        'A specific purchase type'
      );
      fireEvent.click(specificPurchase);

      expect(
        await screen.findByLabelText('Any purchase category')
      ).toBeChecked();
      expect(
        await screen.findByLabelText('Any location in my account')
      ).toBeChecked();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      await waitFor(() => expect(saveBtn).not.toBeDisabled());

      const specificCategory = await screen.findByLabelText(
        'Specific purchase category'
      );
      fireEvent.click(specificCategory);
      await waitFor(() => expect(saveBtn).not.toBeDisabled());

      const specificLocation = await screen.findByLabelText(
        'Specific location(s) in my account'
      );
      fireEvent.click(specificLocation);

      const [productSelect] = await screen.getAllByPlaceholderText('Select');
      expect(productSelect).toBeInTheDocument();
      fireEvent.click(productSelect.querySelector('.input-click-handler'));

      const product = await screen.findByText('Equipment');
      fireEvent.click(product);

      await waitFor(() => {
        const apolloSelects = screen.getAllByPlaceholderText('Select');
        expect(apolloSelects).toHaveLength(2);
      });

      const [, apolloSelect] = await screen.findAllByPlaceholderText('Select');
      fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

      const yogaLocation = await screen.findByText('Yoga');
      expect(yogaLocation).toBeInTheDocument();
      fireEvent.click(yogaLocation);

      await waitFor(() => expect(saveBtn).not.toBeDisabled());
    });
  });
});
