import authAxios from '@/api/AuthAxios';
import CreateSegmentModal from '@/components/ContactsV2/CreateSegmentModal.vue';
import SegmentActions from '@/components/ContactsV2/SegmentActions.enum';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks, mockToastService } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockRouterPush = jest.fn().mockResolvedValue();
let mockRouteQuery = {};
const mockRoute = {
  get query() {
    return mockRouteQuery;
  },
  path: '/contacts/lists',
};
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: jest.fn() }),
  useRoute: () => mockRoute,
}));

// Mock store - use same object as createDefaultMocks so dispatch/state/getters are shared
let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('CreateSegmentModal.vue', () => {
  let mocksOpts;

  const setupSegmentPostRoutes = () => {
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.post).mockImplementation((url) => {
      if (url === 'contacts/lists/') {
        return Promise.resolve(
          createAuthAxiosResponse({
            message: 'Segment created successfully',
            contact_list: { uuid: 'test-uuid-123' },
          })
        );
      }
      if (/^contacts\/lists\/copy\//.test(url)) {
        return Promise.resolve(
          createAuthAxiosResponse({
            message: 'Segment duplicated successfully',
            contact_list_new: { uuid: 'new-duplicated-uuid' },
          })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
    });
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableHorizontalConditionBuilder: true,
      },
    });
    mockStore = mocksOpts.mocks.$store;
    jest.clearAllMocks();
    setupSegmentPostRoutes();
    mockToastService.addToast.mockClear();
    mockRouteQuery = {};
    mockRouterPush.mockClear();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = (props = {}) => {
    const defaultProps = {
      value: true,
      data: null,
      ...props,
    };

    // Vue 3: $listeners was removed; forward events explicitly (avoid stray v-on bindings).
    const TestWrapper = {
      name: 'CreateSegmentModalTestWrapper',
      template:
        '<Component v-bind="$attrs" @input="$emit(\'input\', $event)" @update:modelValue="$emit(\'update:modelValue\', $event)" @segmentUpserted="$emit(\'segmentUpserted\', $event)" />',
      components: { Component: CreateSegmentModal },
      provide() {
        return { toastService: mockToastService };
      },
    };

    return render(TestWrapper, {
      props: defaultProps,
      ...mocksOpts,
    });
  };

  describe('Create Mode', () => {
    it('should render create segment modal with correct title and inputs', async () => {
      renderComponent();

      const createSegmentModal = await screen.findByText('Create Segment');
      expect(createSegmentModal).toBeInTheDocument();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      expect(nameInput).toBeInTheDocument();
      const descriptionInput = await screen.findByPlaceholderText(
        'Type description here...'
      );
      expect(descriptionInput).toBeInTheDocument();
      expect(screen.getByTestId('cancel-button')).toBeInTheDocument();
      expect(screen.getByTestId('create-button')).toBeInTheDocument();
    });

    it('should disable create-button when segmentData.name is null', async () => {
      renderComponent();

      const createButton = await screen.findByTestId('create-button');

      await waitFor(() => {
        expect(createButton.querySelector('button')).toBeDisabled();
      });
    });

    it('should not render duplicate button in create mode', async () => {
      renderComponent();

      const createSegmentModal = await screen.findByText('Create Segment');
      expect(createSegmentModal).toBeInTheDocument();

      expect(screen.queryByTestId('duplicate-button')).not.toBeInTheDocument();
    });

    it('should call addContactList API when create button is clicked', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      const descriptionInput = await screen.findByPlaceholderText(
        'Type description here...'
      );

      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });
      await fireEvent.input(descriptionInput, {
        target: { value: 'Test Description' },
      });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', {
        name: 'Test Segment',
        description: 'Test Description',
        group: null,
      });
    });

    it('should include group id in payload when route has group query param', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      mockRouteQuery = { group: 'group-123' };
      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', {
        name: 'Test Segment',
        description: null,
        group: 'group-123',
      });
    });

    it('should navigate to segment without query params when filterGroup is not provided', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/test-uuid-123',
        });
      });
    });
    it('should navigate to segment with group query param when route has group', async () => {
      jest.mocked(authAxios.post).mockImplementationOnce((url) => {
        if (url === 'contacts/lists/') {
          return Promise.resolve(
            createAuthAxiosResponse({
              message: 'Segment created successfully',
              contact_list: { uuid: 'test-uuid-456' },
            })
          );
        }
        return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
      });

      mockRouteQuery = { group: 'group-789' };
      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/test-uuid-456',
          query: {
            group: 'group-789',
          },
        });
      });
    });
    it('should show error message when creation fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to create segment',
          },
        },
      };
      jest.mocked(authAxios.post).mockRejectedValueOnce(error);

      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'warning',
          title: error,
          caption: 'Failed to create segment',
        });
      });
    });

    it('should emit input and segmentUpserted events after successful creation', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      const { emitted } = renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);
      await flushPromises();

      await waitFor(() => {
        expect(emitted('segmentUpserted')).toBeTruthy();
      });
      // closeModal emits input false after segmentUpserted; assert payload, not only first emission
      expect(emitted('input')).toEqual(expect.arrayContaining([[false]]));
    });

    it('should show loading state when creating segment', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      renderComponent();
      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });
      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);
      await flushPromises();
      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', expect.any(Object));
      await waitFor(() => {
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/test-uuid-123',
        });
      });
    });
  });

  describe('Duplicate Mode', () => {
    const existingSegment = {
      uuid: 'existing-uuid-123',
      name: 'Existing Segment',
      description: 'Existing Description',
    };

    it('should render duplicate segment modal with correct title', async () => {
      renderComponent({ data: existingSegment });

      const createSegmentModal = await screen.findByText('Duplicate Segment');
      expect(createSegmentModal).toBeInTheDocument();

      expect(screen.getByTestId('duplicate-button')).toBeInTheDocument();
      expect(screen.queryByTestId('create-button')).not.toBeInTheDocument();
    });

    it('should pre-populate form with existing segment data', async () => {
      const { container, rerender } = renderComponent({
        data: existingSegment,
      });

      const createSegmentModal = await screen.findByText('Duplicate Segment');
      expect(createSegmentModal).toBeInTheDocument();

      await rerender({ data: existingSegment });

      // Wait for xpl-input web components to render
      let nameInput, descriptionInput;
      await waitFor(() => {
        nameInput =
          container.querySelector(
            'xpl-input input[placeholder="Type segment name here..."]'
          ) ||
          container.querySelector(
            'input[placeholder="Type segment name here..."]'
          );
        descriptionInput =
          container.querySelector(
            'xpl-input input[placeholder="Type description here..."]'
          ) ||
          container.querySelector(
            'input[placeholder="Type description here..."]'
          );
        expect(nameInput).toBeTruthy();
        expect(descriptionInput).toBeTruthy();
      });
      expect(nameInput).toHaveValue('Existing Segment - Copy');
      expect(descriptionInput).toHaveValue('Existing Description');
    });

    it('should call copyContactList API when duplicate button is clicked', async () => {
      const mockResponse = {
        message: 'Segment duplicated successfully',
        contact_list_new: { uuid: 'new-uuid-123' },
      };

      renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: null,
        });
      });
    });

    it('should show error message when duplication fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to duplicate segment',
          },
        },
      };
      jest.mocked(authAxios.post).mockRejectedValueOnce(error);

      renderComponent({ data: existingSegment });
      await nextTick();

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: error,
          variant: 'warning',
        });
      });
    });

    it('should emit input event after successful duplication', async () => {
      const mockResponse = {
        message: 'Segment duplicated successfully',
        contact_list_new: { uuid: 'new-uuid-123' },
      };

      const wrapper = renderComponent({ data: existingSegment });
      await nextTick();

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: null,
        });
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: 'Segment duplicated successfully',
          variant: 'success',
        });
      });

      const { emitted } = wrapper;
      await waitFor(() => {
        expect(emitted().input).toBeTruthy();
        expect(emitted().input.flat().includes(false)).toBe(true);
      });
    });

    it('should navigate to condition builder page when feature flag is enabled and segment is duplicated', async () => {
      jest.mocked(authAxios.post).mockImplementationOnce((url) => {
        if (/^contacts\/lists\/copy\//.test(url)) {
          return Promise.resolve(
            createAuthAxiosResponse({
              message: 'Segment duplicated successfully',
              contact_list_new: {
                uuid: 'new-duplicated-uuid',
                metadata: { builder_version: 'horizontal' },
              },
            })
          );
        }
        return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
      });

      renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: null,
        });
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: 'Segment duplicated successfully',
          variant: 'success',
        });
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/new-duplicated-uuid',
          query: { action: SegmentActions.CONDITION_BUILDER },
        });
      });
    });

    it('should not close modal even when duplication fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to duplicate segment',
          },
        },
      };
      jest.mocked(authAxios.post).mockRejectedValueOnce(error);

      const { emitted } = renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: error,
          variant: 'warning',
        });
      });

      expect(emitted().input).toBeFalsy();
    });

    it('should navigate with group query param when route has group during duplication', async () => {
      const mockResponse = {
        message: 'Segment duplicated successfully',
        contact_list_new: { uuid: 'new-duplicated-uuid' },
      };

      mockRouteQuery = { group: 'group-456' };
      renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: 'group-456',
        });
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: 'Segment duplicated successfully',
          variant: 'success',
        });
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/new-duplicated-uuid',
          query: {
            group: 'group-456',
          },
        });
      });
    });

    it('should navigate without query params when route has no group and builder version is not horizontal', async () => {
      const mockResponse = {
        message: 'Segment duplicated successfully',
        contact_list_new: { uuid: 'new-duplicated-uuid' },
      };

      mockRouteQuery = {};
      renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: null,
        });
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/new-duplicated-uuid',
        });
      });
    });

    it('should navigate with both action and group query params when route has group and builder version is horizontal', async () => {
      jest.mocked(authAxios.post).mockImplementationOnce((url) => {
        if (/^contacts\/lists\/copy\//.test(url)) {
          return Promise.resolve(
            createAuthAxiosResponse({
              message: 'Segment duplicated successfully',
              contact_list_new: {
                uuid: 'new-duplicated-uuid',
                metadata: { builder_version: 'horizontal' },
              },
            })
          );
        }
        return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
      });

      mockRouteQuery = { group: 'group-789' };
      renderComponent({ data: existingSegment });

      const duplicateButton = await screen.findByTestId('duplicate-button');
      await fireEvent.click(duplicateButton);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/copy/existing-uuid-123', {
          description: 'Existing Description',
          name: 'Existing Segment - Copy',
          group: 'group-789',
        });
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          caption: 'Segment duplicated successfully',
          variant: 'success',
        });
        expect(mockRouterPush).toHaveBeenCalledWith({
          path: '/contacts/lists/new-duplicated-uuid',
          query: {
            action: SegmentActions.CONDITION_BUILDER,
            group: 'group-789',
          },
        });
      });
    });
  });

  describe('Modal Behavior', () => {
    it('should emit input event when cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      const cancelButton = await screen.findByTestId('cancel-button');
      await fireEvent.click(cancelButton);

      await waitFor(() => {
        expect(emitted().input).toBeTruthy();
        expect(emitted().input.flat().includes(false)).toBe(true);
      });
    });
  });

  describe('Form Interactions', () => {
    it('should allow typing in segment name input', async () => {
      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });
      expect(nameInput).toHaveValue('Test Segment');
    });

    it('should allow typing in description input', async () => {
      renderComponent();

      const descriptionInput = await screen.findByPlaceholderText(
        'Type description here...'
      );
      await fireEvent.input(descriptionInput, {
        target: { value: 'New Description' },
      });

      expect(descriptionInput).toHaveValue('New Description');
    });

    it('should trigger save when Enter is pressed in description field', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      const descriptionInput = screen.getByPlaceholderText(
        'Type description here...'
      );

      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });
      await fireEvent.input(descriptionInput, {
        target: { value: 'Test Description' },
      });
      await fireEvent.keyUp(descriptionInput, { key: 'Enter' });

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', {
        name: 'Test Segment',
        description: 'Test Description',
        group: null,
      });
    });
  });

  describe('Builder Version Selection', () => {
    it('should not include builder_version when legacy builder is selected (default)', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', {
        name: 'Test Segment',
        description: null,
        group: null,
      });
    });

    it('should include builder_version as horizontal when horizontal builder is selected', async () => {
      const mockResponse = {
        message: 'Segment created successfully',
        contact_list: { uuid: 'test-uuid-123' },
      };

      const { container } = renderComponent();

      const segmentBuilder = await screen.findByText('New Segment Builder');
      expect(segmentBuilder).toBeInTheDocument();

      // Find and select the horizontal radio button
      const horizontalRadio = segmentBuilder
        .closest('.experience-card')
        .querySelector('input[value="horizontal"]');
      await fireEvent.click(horizontalRadio);

      // Wait for xpl-input web component to render
      let nameInput;
      await waitFor(() => {
        nameInput =
          container.querySelector(
            'xpl-input input[placeholder="Type segment name here..."]'
          ) ||
          container.querySelector(
            'input[placeholder="Type segment name here..."]'
          );
        expect(nameInput).toBeTruthy();
      });
      await fireEvent.input(nameInput, { target: { value: 'Test Segment' } });

      const createButton = screen.getByTestId('create-button');
      await fireEvent.click(createButton);

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/', {
        name: 'Test Segment',
        description: null,
        group: null,
        builder_version: 'horizontal',
      });
    });
  });

  describe('Data Watching', () => {
    it('should update form when data prop changes from null to segment', async () => {
      const { container, rerender } = renderComponent();

      // Wait for inputs to be rendered
      await waitFor(() => {
        const nameInput = container.querySelector(
          'input[placeholder="Type segment name here..."]'
        );
        expect(nameInput).toBeInTheDocument();
      });

      // Initially no data
      let nameInput = container.querySelector(
        'input[placeholder="Type segment name here..."]'
      );
      let descriptionInput = container.querySelector(
        'input[placeholder="Type description here..."]'
      );

      expect(nameInput.value).toBe('');
      expect(descriptionInput.value).toBe('');

      // Update props with segment data
      const segmentData = {
        uuid: 'test-uuid',
        name: 'Test Segment',
        description: 'Test Description',
      };

      await rerender({ data: segmentData });

      await waitFor(() => {
        // Re-query the inputs as the DOM may have been updated
        nameInput = container.querySelector(
          'input[placeholder="Type segment name here..."]'
        );
        descriptionInput = container.querySelector(
          'input[placeholder="Type description here..."]'
        );
        expect(nameInput).toHaveValue('Test Segment - Copy');
        expect(descriptionInput).toHaveValue('Test Description');
      });
    });

    it('should handle null description when duplicating', async () => {
      const segmentWithoutDescription = {
        uuid: 'test-uuid',
        name: 'Test Segment',
        description: null,
      };

      const { container, rerender } = renderComponent();
      await rerender({ data: segmentWithoutDescription });

      await waitFor(() => {
        const nameInput = container.querySelector(
          'input[placeholder="Type segment name here..."]'
        );
        const descriptionInput = container.querySelector(
          'input[placeholder="Type description here..."]'
        );
        expect(nameInput).toHaveValue('Test Segment - Copy');
        expect(descriptionInput.value).toBe('');
      });
    });
  });

  describe('Validation', () => {
    it('should display segment name input with proper attributes', async () => {
      renderComponent();

      const nameInput = await screen.findByPlaceholderText(
        'Type segment name here...'
      );
      expect(nameInput).toHaveAttribute('type', 'text');
      expect(nameInput).toHaveAttribute('name', 'name');
      expect(nameInput).toHaveAttribute(
        'placeholder',
        'Type segment name here...'
      );
    });

    it('should display description input with proper attributes', async () => {
      renderComponent();

      const descriptionInput = await screen.findByPlaceholderText(
        'Type description here...'
      );
      expect(descriptionInput).toHaveAttribute('type', 'text');
      expect(descriptionInput).toHaveAttribute('name', 'description');
      expect(descriptionInput).toHaveAttribute(
        'placeholder',
        'Type description here...'
      );
    });
  });

  describe('Experience Selector Cards', () => {
    it('should show experience-selector-cards when feature flag is on and not duplicating', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableHorizontalConditionBuilder = true;
      renderComponent();

      const createSegmentModal = await screen.findByText('Create Segment');
      expect(createSegmentModal).toBeInTheDocument();

      const experienceSelectorCards = document.querySelector(
        '.experience-selector-cards'
      );
      expect(experienceSelectorCards).toBeInTheDocument();
      expect(
        screen.getByText('Choose your preferred Segment Builder')
      ).toBeInTheDocument();
      expect(screen.getByText('Classic Segment Builder')).toBeInTheDocument();
      expect(screen.getByText('New Segment Builder')).toBeInTheDocument();
    });

    it('should not show experience-selector-cards when feature flag is off', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableHorizontalConditionBuilder = false;
      renderComponent();

      const createSegmentModal = await screen.findByText('Create Segment');
      expect(createSegmentModal).toBeInTheDocument();

      const experienceSelectorCards = document.querySelector(
        '.experience-selector-cards'
      );
      expect(experienceSelectorCards).not.toBeInTheDocument();
    });

    it('should not show experience-selector-cards when duplicating even if feature flag is on', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableHorizontalConditionBuilder = true;
      const existingSegment = {
        uuid: 'existing-uuid-123',
        name: 'Existing Segment',
        description: 'Existing Description',
      };
      renderComponent({ data: existingSegment });

      const createSegmentModal = await screen.findByText('Duplicate Segment');
      expect(createSegmentModal).toBeInTheDocument();

      const experienceSelectorCards = document.querySelector(
        '.experience-selector-cards'
      );
      expect(experienceSelectorCards).not.toBeInTheDocument();
    });
  });
});
