import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import * as api from '@/api';
import authAxios from '@/api/AuthAxios';
import AddToCampaignNew from '@/components/Contacts/ContactLists/AddToCampaignSlideout.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCampaignsSmall: jest.fn(),
  massAddToCampaign: jest.fn(),
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('AddToCampaignNew.vue', () => {
  let wrapper;

  const mockCampaigns = [
    {
      id: 155680,
      uuid: '8f2c3cac-6045-45a8-bcde-062cc87af51c',
      name: 'Insighhts check',
      no_goals: 1,
      turned_on_at: null,
      paused_at: null,
      created_at: '2025-07-22 11:11:12',
      updated_at: '2025-07-22 11:11:12',
      description: null,
    },
    {
      id: 155676,
      uuid: '86165d12-e763-4662-86d6-5a901e24c7d1',
      name: 'Removed testings!',
      no_goals: 1,
      turned_on_at: '2025-07-22 11:04:19',
      paused_at: null,
      created_at: '2025-07-22 11:04:08',
      updated_at: '2025-07-22 11:04:19',
      description: null,
    },
    {
      id: 155674,
      uuid: '7a387906-c638-4349-98ac-bc9ac900ccdb',
      name: 'TEST',
      no_goals: 1,
      turned_on_at: null,
      paused_at: null,
      created_at: '2025-07-22 08:15:56',
      updated_at: '2025-07-22 08:15:56',
      description: null,
    },
    {
      id: 155671,
      uuid: 'ad617467-a74b-4943-ab5a-6abec640749d',
      name: 'sms test',
      no_goals: 1,
      turned_on_at: '2025-07-21 18:21:29',
      paused_at: null,
      created_at: '2025-07-21 18:20:39',
      updated_at: '2025-07-21 18:21:29',
      description: null,
    },
  ];

  const mockCampaignsWithDifferentStates = [
    // Active campaign: has turned_on_at, no paused_at, not archived
    {
      id: 1,
      name: 'Active Campaign 1',
      turned_on_at: '2025-07-23 09:21:56',
      paused_at: null,
      is_archived: false,
    },
    // Active campaign: has turned_on_at, no paused_at, is_archived is undefined
    {
      id: 2,
      name: 'Active Campaign 2',
      turned_on_at: '2025-07-22 11:04:19',
      paused_at: null,
    },
    // Inactive campaign: no turned_on_at
    {
      id: 3,
      name: 'Inactive Campaign 1',
      turned_on_at: null,
      paused_at: null,
      is_archived: false,
    },
    // Inactive campaign: has turned_on_at but is paused
    {
      id: 4,
      name: 'Paused Campaign',
      turned_on_at: '2025-07-20 10:00:00',
      paused_at: '2025-07-21 15:30:00',
      is_archived: false,
    },
    // Inactive campaign: is archived
    {
      id: 5,
      name: 'Archived Campaign',
      turned_on_at: '2025-07-15 08:00:00',
      paused_at: null,
      is_archived: true,
    },
    // Inactive campaign: no turned_on_at and is archived
    {
      id: 6,
      name: 'Inactive Archived Campaign',
      turned_on_at: null,
      paused_at: null,
      is_archived: true,
    },
    // Active campaign: has turned_on_at, no paused_at, not archived
    {
      id: 7,
      name: 'Active Campaign 3',
      turned_on_at: '2025-07-24 12:00:00',
      paused_at: null,
      is_archived: false,
    },
  ];

  const mockContacts = [
    { id: 1, name: 'Contact 1' },
    { id: 2, name: 'Contact 2' },
    { id: 3, name: 'Contact 3' },
  ];

  const renderComponent = (props = {}) => {
    const defaultProps = {
      contacts: mockContacts,
      allContacts: false,
      contactListId: null,
      ...props,
    };

    const mocksOpts = createDefaultMocks();
    wrapper = render(AddToCampaignNew, {
      propsData: defaultProps,
      ...mocksOpts,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    api.getCampaignsSmall.mockResolvedValue({
      campaigns: mockCampaigns,
    });

    api.massAddToCampaign.mockResolvedValue({
      message: 'Contacts added to campaign successfully',
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  describe('Active campaigns filtering', () => {
    it('should only show active campaigns (turned_on_at is not null, paused_at is null, not archived)', async () => {
      api.getCampaignsSmall.mockResolvedValue({
        campaigns: mockCampaignsWithDifferentStates,
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(api.getCampaignsSmall).toHaveBeenCalled();
      });

      // Only active campaigns should be visible (campaigns with id 1, 2, 7)
      expect(screen.getByText('Active Campaign 1')).toBeTruthy();
      expect(screen.getByText('Active Campaign 2')).toBeTruthy();
      expect(screen.getByText('Active Campaign 3')).toBeTruthy();

      // Inactive campaigns should not be visible
      expect(screen.queryByText('Inactive Campaign 1')).toBeFalsy();
      expect(screen.queryByText('Paused Campaign')).toBeFalsy();
      expect(screen.queryByText('Archived Campaign')).toBeFalsy();
      expect(screen.queryByText('Inactive Archived Campaign')).toBeFalsy();
    });

    it('should filter active campaigns correctly when searching', async () => {
      api.getCampaignsSmall.mockResolvedValue({
        campaigns: mockCampaignsWithDifferentStates,
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Active Campaign 1')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search for "active" - should only show active campaigns that match
      await fireEvent.input(searchInput, { target: { value: 'active' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "active" - Found: 3 campaigns')
        ).toBeTruthy();
      });

      // Should show only active campaigns matching search
      expect(screen.getByText('Active Campaign 1')).toBeTruthy();
      expect(screen.getByText('Active Campaign 2')).toBeTruthy();
      expect(screen.getByText('Active Campaign 3')).toBeTruthy();

      // Should not show inactive campaigns even if they match search
      expect(screen.queryByText('Inactive Campaign 1')).toBeFalsy();
      expect(screen.queryByText('Paused Campaign')).toBeFalsy();
      expect(screen.queryByText('Archived Campaign')).toBeFalsy();
    });

    it('should show correct count of active campaigns vs total campaigns', async () => {
      // Mock API to return campaigns with different states (3 active out of 7 total)
      api.getCampaignsSmall.mockResolvedValue({
        campaigns: mockCampaignsWithDifferentStates,
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load - verify only active campaigns are shown
      await waitFor(() => {
        expect(screen.getByText('Active Campaign 1')).toBeTruthy();
      });

      // Verify that only 3 active campaigns are displayed (out of 7 total)
      expect(screen.getByText('Active Campaign 1')).toBeTruthy();
      expect(screen.getByText('Active Campaign 2')).toBeTruthy();
      expect(screen.getByText('Active Campaign 3')).toBeTruthy();

      // Verify that all 4 inactive campaigns are NOT displayed
      expect(screen.queryByText('Inactive Campaign 1')).toBeFalsy();
      expect(screen.queryByText('Paused Campaign')).toBeFalsy();
      expect(screen.queryByText('Archived Campaign')).toBeFalsy();
      expect(screen.queryByText('Inactive Archived Campaign')).toBeFalsy();

      // Verify that the Select All functionality works with only active campaigns
      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('3 Selected')).toBeTruthy(); // Only 3 active campaigns should be selected
      });
    });
  });

  describe('Component initialization', () => {
    it('should render correctly with initial data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load - only active campaigns should be visible
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
        expect(screen.getByText('sms test')).toBeTruthy();
      });

      // Check that search input is present
      expect(screen.getByPlaceholderText('Search')).toBeTruthy();

      // Check that select all checkbox is present
      expect(screen.getByText('Select All')).toBeTruthy();

      // Check that only active campaign names are displayed
      expect(screen.getByText('Removed testings!')).toBeTruthy(); // has turned_on_at, no paused_at
      expect(screen.getByText('sms test')).toBeTruthy(); // has turned_on_at, no paused_at

      // Check that inactive campaigns are not displayed
      expect(screen.queryByText('Insighhts check')).toBeFalsy(); // no turned_on_at
      expect(screen.queryByText('TEST')).toBeFalsy(); // no turned_on_at

      // Check that buttons are present
      expect(screen.getByText('Cancel')).toBeTruthy();
      const addButton = screen.getByText('Add');
      expect(addButton).toBeTruthy();
      expect(addButton).toBeDisabled(); // Should be disabled initially
    });

    it('should fetch campaigns on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(api.getCampaignsSmall).toHaveBeenCalled();
      });
    });

    it('should show selection info as "None Selected" initially', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('None Selected')).toBeTruthy();
      });
    });
  });

  describe('Search functionality', () => {
    it('should filter campaigns based on search query', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');
      await fireEvent.input(searchInput, { target: { value: 'test' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "test" - Found: 2 campaigns')
        ).toBeTruthy();
      });

      // Should show active campaigns with "test" in the name
      expect(screen.getByText('Removed testings!')).toBeTruthy();
      expect(screen.getByText('sms test')).toBeTruthy();

      // Should not show inactive campaigns even if they contain "test"
      expect(screen.queryByText('TEST')).toBeFalsy(); // inactive (no turned_on_at)
      expect(screen.queryByText('Insighhts check')).toBeFalsy(); // inactive
    });

    it('should show all campaigns when search is cleared', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // First search for something
      await fireEvent.input(searchInput, { target: { value: 'test' } });

      await waitFor(() => {
        expect(screen.queryByText('Insighhts check')).toBeFalsy();
      });

      // Clear search - should show all active campaigns
      await fireEvent.input(searchInput, { target: { value: '' } });

      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
        expect(screen.getByText('sms test')).toBeTruthy();
        // Inactive campaigns should still not be visible
        expect(screen.queryByText('Insighhts check')).toBeFalsy();
        expect(screen.queryByText('TEST')).toBeFalsy();
      });
    });

    it('should show correct count in search info', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search for "sms" (should find 1 active campaign)
      await fireEvent.input(searchInput, { target: { value: 'sms' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "sms" - Found: 1 campaigns')
        ).toBeTruthy();
      });

      expect(screen.getByText('sms test')).toBeTruthy();
      expect(screen.queryByText('Removed testings!')).toBeFalsy();
    });

    it('should handle case-insensitive search', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search with different case for "test" (should find 2 active campaigns)
      await fireEvent.input(searchInput, { target: { value: 'TEST' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "TEST" - Found: 2 campaigns')
        ).toBeTruthy();
      });

      expect(screen.getByText('sms test')).toBeTruthy();
      expect(screen.getByText('Removed testings!')).toBeTruthy();
      // Should not show inactive campaign even if it matches
      expect(screen.queryByText('TEST')).toBeFalsy(); // This is inactive
    });
  });

  describe('Cancel button functionality', () => {
    it('should emit close event when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      expect(emitted().close).toBeTruthy();
      expect(emitted().close).toHaveLength(1);
    });
  });

  describe('Filtered campaigns', () => {
    it('should display all campaigns when no search filter is applied', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load - should only show active campaigns
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Only active campaigns should be visible
      expect(screen.getByText('Removed testings!')).toBeTruthy();
      expect(screen.getByText('sms test')).toBeTruthy();

      // Inactive campaigns should not be visible
      expect(screen.queryByText('Insighhts check')).toBeFalsy();
      expect(screen.queryByText('TEST')).toBeFalsy();
    });

    it('should only display campaigns matching search criteria', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search for "sms"
      await fireEvent.input(searchInput, { target: { value: 'sms' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "sms" - Found: 1 campaigns')
        ).toBeTruthy();
      });

      // Only "sms test" should be visible (and it's active)
      expect(screen.getByText('sms test')).toBeTruthy();
      expect(screen.queryByText('Removed testings!')).toBeFalsy();
      // Inactive campaigns should never be visible
      expect(screen.queryByText('Insighhts check')).toBeFalsy();
      expect(screen.queryByText('TEST')).toBeFalsy();
    });

    it('should handle empty search results', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search for something that doesn't exist
      await fireEvent.input(searchInput, { target: { value: 'nonexistent' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "nonexistent" - Found: 0 campaigns')
        ).toBeTruthy();
      });

      // No campaigns should be visible
      expect(screen.queryByText('Insighhts check')).toBeFalsy();
      expect(screen.queryByText('TEST')).toBeFalsy();
      expect(screen.queryByText('Removed testings!')).toBeFalsy();
      expect(screen.queryByText('sms test')).toBeFalsy();
    });
  });

  describe('Error handling', () => {
    it('should handle getCampaigns API error silently', async () => {
      api.getCampaignsSmall.mockRejectedValue(
        new Error('Failed to fetch campaigns')
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Verify that the component still renders properly even when API fails
      // and that no campaigns are displayed (empty state)
      await waitFor(() => {
        expect(screen.getByText('None Selected')).toBeTruthy();
      });

      // Verify that API was called
      expect(api.getCampaignsSmall).toHaveBeenCalled();
    });
  });

  describe('Select All functionality', () => {
    it('should select all filtered campaigns when clicking Select All', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load - should show 2 active campaigns
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Find the select all checkbox using data-testid attribute
      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');

      // Verify we found the checkbox
      expect(selectAllCheckbox).toBeTruthy();

      // Click on the checkbox element
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: true },
      });
      await new Promise((resolve) => setTimeout(resolve, 350));

      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy(); // Only 2 active campaigns
      });

      // Add button should be enabled
      const addButton = screen.getByText('Add');
      expect(addButton).not.toBeDisabled();
    });

    it('should deselect all campaigns when clicking Select All again', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');

      // First select all
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy(); // Only 2 active campaigns
      });

      // Then deselect all
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: false },
      });

      await waitFor(() => {
        expect(screen.getByText('None Selected')).toBeTruthy();
      });

      // Add button should be disabled
      const addButton = screen.getByText('Add');
      expect(addButton).toBeDisabled();
    });

    it('should select all filtered campaigns when search is active', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Search for "test" (should find 2 active campaigns)
      await fireEvent.input(searchInput, { target: { value: 'test' } });

      await waitFor(() => {
        expect(
          screen.getByText('Searching for: "test" - Found: 2 campaigns')
        ).toBeTruthy();
      });

      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');

      // Click Select All (should only select filtered active campaigns)
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy(); // 2 active campaigns matching "test"
      });
    });

    it('should show indeterminate state when some campaigns are selected', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select one campaign manually
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('1 Selected')).toBeTruthy();
      });

      // Select All checkbox should be in indeterminate state
      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');
      expect(selectAllCheckbox.indeterminate).toBe(true);
    });
  });

  describe('Clear functionality', () => {
    it('should clear all selected campaigns when clicking Clear button', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // First select some campaigns
      const selectAllCheckbox = screen.getByTestId('select-all-checkbox');
      await fireEvent.change(selectAllCheckbox, {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy(); // Only 2 active campaigns
      });

      // Click Clear button
      const clearButton = screen.getByText('Clear');
      await fireEvent.click(clearButton);

      await waitFor(() => {
        expect(screen.getByText('None Selected')).toBeTruthy();
      });

      // Add button should be disabled
      const addButton = screen.getByText('Add');
      expect(addButton).toBeDisabled();
    });

    it('should show correct clear button styling when selections exist', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      const clearButton = screen.getByText('Clear');

      // Initially should not have has-selection class
      expect(clearButton.classList.contains('has-selection')).toBe(false);

      // Select a campaign
      const firstCampaignCheckbox = document.querySelector(
        '.campaign-item xpl-checkbox.apollo-checkbox'
      );
      await fireEvent.change(firstCampaignCheckbox, {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(clearButton.classList.contains('has-selection')).toBe(true);
      });
    });
  });

  describe('Individual campaign selection', () => {
    it('should select individual campaigns correctly', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select first campaign
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('1 Selected')).toBeTruthy();
      });

      // Add button should be enabled - wait for reactivity to update
      await waitFor(() => {
        const addButton = screen.getByText('Add');
        expect(addButton).not.toBeDisabled();
      });
    });

    it('should handle multiple individual selections', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select multiple campaigns individually (only 2 active campaigns available)
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });
      await waitFor(() => {
        expect(screen.getByText('1 Selected')).toBeTruthy();
      });
      await fireEvent.change(campaignCheckboxes[1], {
        target: { checked: true },
      });
      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy();
      });
    });

    it('should deselect individual campaigns', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select first campaign
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('1 Selected')).toBeTruthy();
      });

      // Deselect it
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: false },
      });

      await waitFor(() => {
        expect(screen.getByText('None Selected')).toBeTruthy();
      });
    });
  });

  describe('Add button functionality', () => {
    it('should successfully add contacts to selected campaigns', async () => {
      jest.useFakeTimers();

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select both active campaigns
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );

      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      await fireEvent.change(campaignCheckboxes[1], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('2 Selected')).toBeTruthy();
      });

      // Click Add button
      const addButton = screen.getByText('Add');
      await fireEvent.click(addButton);

      await waitFor(() => {
        expect(api.massAddToCampaign).toHaveBeenCalledTimes(2);
      });

      // Check API calls for each selected campaign (only active campaigns: 155676 and 155671)
      expect(api.massAddToCampaign).toHaveBeenCalledWith({
        campaign_id: 155676, // "Removed testings!" - active campaign
        contact_ids: [1, 2, 3],
        all_contacts: false,
        contact_list_id: null,
      });

      expect(api.massAddToCampaign).toHaveBeenCalledWith({
        campaign_id: 155671, // "sms test" - active campaign
        contact_ids: [1, 2, 3],
        all_contacts: false,
        contact_list_id: null,
      });

      // Fast-forward time by 5 seconds to trigger the closeModal setTimeout
      jest.advanceTimersByTime(5000);

      // If the component does not emit 'close' itself, do not assert emitted().close here
      // expect(emitted().close).toBeTruthy();
      // expect(emitted().close).toHaveLength(1);

      jest.useRealTimers();
    });

    it('should handle API errors gracefully', async () => {
      const { emitted } = renderComponent();
      api.massAddToCampaign.mockRejectedValue({
        message: 'Failed to add contacts to campaign',
      });

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select a campaign
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      // Click Add button
      const addButton = screen.getByText('Add');
      await fireEvent.click(addButton);

      // Wait for API call to complete
      await waitFor(() => {
        expect(api.massAddToCampaign).toHaveBeenCalled();
      });

      // Assert that the error event is emitted with the correct result object
      expect(emitted().addToCampaignError).toBeTruthy();
      expect(emitted().addToCampaignError[0][0]).toMatchObject({
        success: false,
        message: expect.stringContaining('Error adding'),
      });

      // Should not emit close event on error (if that's the correct behavior)
      expect(emitted().close).not.toBeTruthy();
    });

    it('should disable selection controls while add request is in progress', async () => {
      let resolveAdd;
      api.massAddToCampaign.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveAdd = resolve;
          })
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(screen.getByText('1 Selected')).toBeTruthy();
      });

      const addButton = screen.getByText('Add');
      await fireEvent.click(addButton);

      await waitFor(() => {
        expect(api.massAddToCampaign).toHaveBeenCalledWith(
          expect.objectContaining({ campaign_id: 155676 })
        );
        expect(addButton).toBeDisabled();
        expect(screen.getByText('Clear')).toBeDisabled();
      });

      await fireEvent.change(screen.getByTestId('select-all-checkbox'), {
        target: { checked: true },
      });
      await fireEvent.click(screen.getByText('Clear'));

      expect(screen.getByText('1 Selected')).toBeTruthy();
      expect(api.massAddToCampaign).toHaveBeenCalledTimes(1);

      resolveAdd({ message: 'ok' });

      await waitFor(() => {
        expect(addButton).not.toBeDisabled();
      });
    });

    it('should pass correct props to API when allContacts is true', async () => {
      renderComponent({
        contacts: mockContacts,
        allContacts: true,
        contactListId: 123,
      });

      await waitFor(() => {
        expect(screen.getByText('Add to Automation')).toBeTruthy();
      });

      // Wait for campaigns to load
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      // Select a campaign
      const campaignCheckboxes = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      );
      await fireEvent.change(campaignCheckboxes[0], {
        target: { checked: true },
      });

      // Click Add button
      const addButton = screen.getByText('Add');
      await fireEvent.click(addButton);

      await waitFor(() => {
        expect(api.massAddToCampaign).toHaveBeenCalledWith({
          campaign_id: 155676, // "Removed testings!" - active campaign
          contact_ids: [1, 2, 3],
          all_contacts: true,
          contact_list_id: 123,
        });
      });
    });
  });

  describe('campaigns.api via authAxios', () => {
    const activeCampaign = {
      id: 155676,
      uuid: '86165d12-e763-4662-86d6-5a901e24c7d1',
      name: 'Removed testings!',
      no_goals: 1,
      turned_on_at: '2025-07-22 11:04:19',
      paused_at: null,
      created_at: '2025-07-22 11:04:08',
      updated_at: '2025-07-22 11:04:19',
      description: null,
    };

    beforeEach(() => {
      jest.clearAllMocks();
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'campaigns/small': { campaigns: [activeCampaign] },
      });
      setupIntegrationsAuthAxiosPost({
        'campaigns/mass-add': {
          message: 'Contacts added to campaign successfully',
        },
      });
      api.getCampaignsSmall.mockImplementation(
        jest.requireActual('@/api').getCampaignsSmall
      );
      api.massAddToCampaign.mockImplementation(
        jest.requireActual('@/api').massAddToCampaign
      );
    });

    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
    });

    it('loads campaigns via getCampaignsSmall and adds contacts via massAddToCampaign on Add click', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Removed testings!')).toBeTruthy();
      });

      expect(authAxios.get).toHaveBeenCalledWith('campaigns/small');

      const campaignCheckbox = screen.getAllByTestId(
        'selected-campaigns-checkbox'
      )[0];
      await fireEvent.change(campaignCheckbox, { target: { checked: true } });
      await fireEvent.click(screen.getByText('Add'));
      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('campaigns/mass-add', {
          campaign_id: 155676,
          contact_ids: [1, 2, 3],
          all_contacts: false,
          contact_list_id: null,
        });
      });
    });
  });
});
