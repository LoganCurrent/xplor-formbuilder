import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import authAxios from '@/api/AuthAxios';
import SegmentHeader from '@/components/ContactsV2/SegmentHeader.vue';
import store from '@/store';
import { mockToastService, createProviderWrapper } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

// Mock Vue Router composables
const mockRoute = {
  query: {},
};

const mockRouter = {
  push: jest.fn((config) => {
    if (config.query) {
      Object.assign(mockRoute.query, config.query);
    }
  }),
  replace: jest.fn((config) => {
    if (config.query) {
      Object.assign(mockRoute.query, config.query);
    }
  }),
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}));

// Mock the store
jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      isHQ: false,
    },
    state: {
      segmentGroups: [],
    },
    dispatch: jest.fn().mockResolvedValue([]),
  },
}));

describe('SegmentHeader.vue', () => {
  const createDefaultProps = () => ({
    segmentData: {
      id: 123,
      name: 'Test Segment',
      description: 'Test segment description',
      metadata: null,
      number_of_synced_child_segments: 0,
    },
  });

  const renderComponent = (props = {}, options = {}) => {
    const defaultProps = createDefaultProps();
    const TestWrapper = createProviderWrapper(
      SegmentHeader,
      { toastService: mockToastService },
      '<SegmentHeader v-bind="$attrs" v-on="$listeners" />'
    );
    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
      ...options,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockToastService.addToast.mockClear();
    mockRoute.query = {};
    mockRouter.push.mockClear();
    mockRouter.replace.mockClear();
    store.state.segmentGroups = [];
    store.getters.isHQ = false;
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      'contacts/lists/123': (_url, _config, body) => ({
        contact_list: {
          id: 123,
          name: body?.name ?? 'Test Segment',
          description: body?.description ?? 'Test segment description',
        },
      }),
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    // Clean up after each test to prevent state pollution
    document.body.innerHTML = '';
  });

  describe('Component Rendering', () => {
    it('renders the component with basic elements', () => {
      renderComponent();

      expect(screen.getByText('Segments')).toBeInTheDocument();
      expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      expect(screen.getAllByText('Test Segment')).toHaveLength(2); // breadcrumb + editable
      expect(screen.getByText('Test segment description')).toBeInTheDocument();
    });

    it('renders segment name in editable text component', () => {
      renderComponent();

      const segmentNameContainer = screen.getByTestId('segment-name');
      expect(segmentNameContainer).toBeInTheDocument();

      // Check that segment name is within the segment-name container
      const nameInContainer = segmentNameContainer.querySelector(
        '.display-text-value'
      );
      expect(nameInContainer).toHaveTextContent('Test Segment');
    });

    it('renders segment description in editable text component', () => {
      renderComponent();

      expect(screen.getByText('Test segment description')).toBeInTheDocument();
    });

    it('renders actions slot area', () => {
      renderComponent(
        {},
        {
          slots: {
            default: '<button>Test Action</button>',
          },
        }
      );

      expect(screen.getByText('Test segment description')).toBeInTheDocument();
    });
  });

  describe('Sync Badge', () => {
    it('does not show sync badge with default store settings', () => {
      renderComponent({
        segmentData: {
          ...createDefaultProps().segmentData,
          number_of_synced_child_segments: 3,
        },
      });

      expect(screen.queryByText(/Synced to/)).not.toBeInTheDocument();
    });
  });

  describe('Text Editing', () => {
    it('updates segment name when TextEditable emits onSave', async () => {
      const mockRefreshSegment = jest.fn();

      renderComponent({
        refreshSegment: mockRefreshSegment,
      });

      // Find the name TextEditable and trigger edit mode
      const segmentNameContainer = screen.getByTestId('segment-name');
      const nameDisplay = segmentNameContainer.querySelector(
        '.display-text-container'
      );
      await fireEvent.click(nameDisplay);

      // Modify the input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Updated Segment Name');

      // Save the changes
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith('contacts/lists/123', {
          description: 'Test segment description',
          name: 'Updated Segment Name',
        });
        // The component calls refreshSegment to notify parent to update props
        expect(mockRefreshSegment).toHaveBeenCalledWith({ showLoader: false });
      });
    });

    it('updates segment description when TextEditable emits onSave', async () => {
      const mockRefreshSegment = jest.fn();

      renderComponent({
        refreshSegment: mockRefreshSegment,
      });

      // Find the description TextEditable and trigger edit mode
      const descriptionDisplay = screen.getByText('Test segment description');
      await fireEvent.click(descriptionDisplay.parentElement);

      // Modify the input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Updated description');

      // Save the changes
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith('contacts/lists/123', {
          description: 'Updated description',
          name: 'Test Segment',
        });
        // The component calls refreshSegment to notify parent to update props
        expect(mockRefreshSegment).toHaveBeenCalledWith({ showLoader: false });
      });
    });

    it('handles empty description with placeholder', () => {
      renderComponent({
        segmentData: {
          ...createDefaultProps().segmentData,
          description: '',
        },
      });

      expect(screen.getByText('Add Description')).toBeInTheDocument();
    });
  });

  describe('Toast Messages', () => {
    it('shows success toast when name is updated', async () => {
      renderComponent();

      // Trigger name edit
      const segmentNameContainer = screen.getByTestId('segment-name');
      const nameDisplay = segmentNameContainer.querySelector(
        '.display-text-container'
      );
      await fireEvent.click(nameDisplay);

      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Updated Name');

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'success',
          title: 'Name updated',
        });
      });
    });

    it('shows error toast when update fails', async () => {
      jest.mocked(authAxios.put).mockRejectedValueOnce(new Error('API Error'));

      renderComponent();

      // Trigger name edit
      const segmentNameContainer = screen.getByTestId('segment-name');
      const nameDisplay = segmentNameContainer.querySelector(
        '.display-text-container'
      );
      await fireEvent.click(nameDisplay);

      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Updated Name');

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'warning',
          title: 'Failed to update name',
        });
      });
    });

    it('shows success toast when description is updated', async () => {
      renderComponent();

      // Trigger description edit
      const descriptionDisplay = screen.getByText('Test segment description');
      await fireEvent.click(descriptionDisplay.parentElement);

      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Updated description');

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'success',
          title: 'Description updated',
        });
      });
    });
  });

  describe('Prop Reactivity', () => {
    it('updates breadcrumb when segmentData prop changes', async () => {
      const { rerender } = renderComponent();

      expect(screen.getAllByText('Test Segment')).toHaveLength(2);

      await rerender({
        segmentData: {
          ...createDefaultProps().segmentData,
          name: 'Updated Segment',
          description: 'Updated description',
        },
      });

      // Both breadcrumb and TextEditable should update when props change
      // Use getAllByText since the name appears in both places
      await waitFor(() => {
        expect(screen.getAllByText('Updated Segment')).toHaveLength(2);
      });

      // Verify description also updates
      expect(screen.getByText('Updated description')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles null/undefined segment data gracefully', () => {
      renderComponent({
        segmentData: {
          id: null,
          name: '',
          description: null,
          metadata: null,
          number_of_synced_child_segments: null,
        },
      });

      expect(screen.getByText('Click to edit')).toBeInTheDocument();
      expect(screen.getByText('Add Description')).toBeInTheDocument();
    });

    it('handles special characters in segment name and description', () => {
      const specialText = 'Test & Segment';
      renderComponent({
        segmentData: {
          ...createDefaultProps().segmentData,
          name: specialText,
          description: specialText,
        },
      });

      expect(screen.getAllByText(specialText)).toHaveLength(3); // breadcrumb + name + description
    });
  });

  describe('Breadcrumb Navigation with Group Segments', () => {
    it('displays full breadcrumb path when segment is linked to a group', async () => {
      const mockGroupId = 456;
      const mockGroupName = 'Marketing Group';

      store.state.segmentGroups = [{ id: mockGroupId, name: mockGroupName }];
      mockRoute.query = {
        group: mockGroupId,
      };

      renderComponent({
        segmentData: {
          ...createDefaultProps().segmentData,
          tag_id: mockGroupId,
        },
      });

      // Wait for the component to mount and render the group breadcrumb
      await waitFor(() => {
        expect(screen.getByText(mockGroupName)).toBeInTheDocument();
      });

      // Verify full breadcrumb path is shown: Segments > Marketing Group > Test Segment
      expect(screen.getByText('Segments')).toBeInTheDocument();
      expect(screen.getAllByText('Test Segment')).toHaveLength(2); // breadcrumb + editable
    });

    it('displays basic breadcrumb when clicked from all segments page', () => {
      const mockGroupId = 456;

      // No query params (as if clicked from all segments page)
      mockRoute.query = {};

      renderComponent({
        segmentData: {
          ...createDefaultProps().segmentData,
          tag_id: mockGroupId,
        },
      });

      // Verify basic breadcrumb is shown: Segments > Test Segment (no group in between)
      expect(screen.getByText('Segments')).toBeInTheDocument();
      expect(screen.getAllByText('Test Segment')).toHaveLength(2); // breadcrumb + editable

      // Verify group breadcrumb is NOT shown (no specific group name to check against)
      const breadcrumbItems = screen.getAllByText(/Segments|Test Segment/);
      expect(breadcrumbItems.length).toBe(3); // "Segments" once + "Test Segment" twice
    });
  });
});
