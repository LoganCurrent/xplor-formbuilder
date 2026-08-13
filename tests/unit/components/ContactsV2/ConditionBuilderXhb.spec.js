import { render, waitFor, screen } from '@testing-library/vue';
import ConditionBuilderXhb from '@/components/ContactsV2/ConditionBuilderXhb.vue';
import { updateSegmentConditions, validateRules } from '@/api/uia-segments.api';
import { loadHorizontalBuilder } from '@/utils/load-horizontal-builder';
import { brandbotBridgeConditionsAdapter } from '@/adapters/brandbot-bridge-conditions.adapter';
import SegmentActions from '@/components/ContactsV2/SegmentActions.enum';

jest.mock('@/api/uia-segments.api', () => ({
  updateSegmentConditions: jest.fn(),
  validateRules: jest.fn(),
}));

jest.mock('@/utils/load-horizontal-builder', () => ({
  loadHorizontalBuilder: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/adapters/brandbot-bridge-conditions.adapter', () => ({
  brandbotBridgeConditionsAdapter: { __mockTransport: true },
}));

jest.mock('@/store', () => {
  const mockContextAccount = {
    metadata: JSON.stringify({ internal_account_id: 'acct-internal-1' }),
  };
  return {
    __esModule: true,
    default: {
      state: {
        user: {
          current_account: mockContextAccount,
        },
      },
      getters: {
        contextAccount: mockContextAccount,
      },
    },
  };
});

const mockAddToast = jest.fn();
const mockPush = jest.fn();
const mockRoute = {
  params: { uuid: 'segment-uuid-1' },
  query: {},
  path: '/contacts/segments/segment-uuid-1',
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useRoute: () => mockRoute,
}));

describe('ConditionBuilderXhb.vue', () => {
  let setConditionsApiTransport;
  let createdElements;
  let originalCreateElement;
  let originalCustomElementsGet;

  const brandbotRule = {
    uid: 'rule-1',
    condition: {
      uuid: 'UIA',
      frontend: true,
      vendor_condition_template_uuid: 'tmpl-1',
      vendor_condition_template_version_uuid: 'ver-1',
      steps: [
        {
          type: 'existence',
          step: 1,
          external_id: 'has_email',
          selected_option: 'is_not_null',
        },
      ],
    },
  };

  const xhbRulesPayload = [
    {
      uid: 'rule-1',
      condition: {
        uuid: 'tmpl-1',
        version_uuid: 'ver-1',
        steps: [
          {
            type: 'existence',
            step: 1,
            external_id: 'has_email',
            selected_option: 'is_not_null',
          },
        ],
      },
    },
  ];

  const defaultProps = {
    segment: {
      id: 'segment-id-1',
      uuid: 'segment-uuid-1',
      name: 'Test Segment',
      description: null,
      builder_version: null,
      metadata: null,
      rule: [brandbotRule],
    },
  };

  function createMockXhbElement() {
    const element = document.createElement('div');
    element.mode = undefined;
    element.accountId = undefined;
    element.apiTransport = undefined;
    element.showSaveButton = undefined;
    element.initialRules = undefined;
    createdElements.push(element);
    return element;
  }

  function renderComponent(props = {}) {
    const TestWrapper = {
      template:
        '<ConditionBuilderXhb v-bind="$attrs" @refreshSegment="$emit(\'refreshSegment\', $event)" @update:actions="$emit(\'update:actions\', $event)" />',
      components: { ConditionBuilderXhb },
      provide() {
        return {
          toastService: { addToast: mockAddToast },
        };
      },
    };

    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
    });
  }

  function getLatestActions(emitted) {
    const actions = emitted()['update:actions'];
    expect(actions?.length).toBeGreaterThan(0);
    return actions[actions.length - 1][0];
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockClear();
    mockAddToast.mockClear();
    createdElements = [];
    mockRoute.query = {};

    setConditionsApiTransport = jest.fn();
    window.XcsHorizontalBuilder = {
      setConditionsApiTransport,
      getConditionsApiTransport: jest.fn(),
      register: jest.fn(),
    };

    originalCustomElementsGet = customElements.get.bind(customElements);
    jest.spyOn(customElements, 'get').mockImplementation((name) => {
      if (name === 'xcs-horizontal-builder') {
        return class extends HTMLElement {};
      }
      return originalCustomElementsGet(name);
    });

    originalCreateElement = document.createElement.bind(document);
    jest
      .spyOn(document, 'createElement')
      .mockImplementation((tagName, options) => {
        if (tagName === 'xcs-horizontal-builder') {
          return createMockXhbElement();
        }
        return originalCreateElement(tagName, options);
      });

    loadHorizontalBuilder.mockResolvedValue(undefined);
    updateSegmentConditions.mockResolvedValue({ success: true });
    validateRules.mockReturnValue(true);
  });

  afterEach(() => {
    delete window.XcsHorizontalBuilder;
    jest.restoreAllMocks();
  });

  it('renders the XHB container and mounts the custom element', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByTestId('condition-builder-xhb')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(loadHorizontalBuilder).toHaveBeenCalled();
      expect(setConditionsApiTransport).toHaveBeenCalledWith(
        brandbotBridgeConditionsAdapter
      );
      expect(createdElements).toHaveLength(1);
    });

    const element = createdElements[0];
    expect(element.mode).toBe('embedded');
    expect(element.apiTransport).toBe('custom');
    expect(element.showSaveButton).toBe(false);
    expect(element.accountId).toBe('acct-internal-1');
    expect(element.initialRules).toEqual([
      {
        uid: 'rule-1',
        condition: {
          uuid: 'tmpl-1',
          version_uuid: 'ver-1',
          steps: brandbotRule.condition.steps,
        },
      },
    ]);
  });

  it('emits disabled actions on mount before rules are valid', async () => {
    validateRules.mockReturnValue(false);
    const { emitted } = renderComponent({
      segment: { ...defaultProps.segment, rule: [] },
    });

    await waitFor(() => {
      expect(loadHorizontalBuilder).toHaveBeenCalled();
    });

    const actions = getLatestActions(emitted);
    expect(actions).toMatchObject({
      type: SegmentActions.CONDITION_BUILDER,
      isDisabled: true,
      isLoading: false,
    });
  });

  it('saveCallback calls updateSegmentConditions with BrandBot payload and horizontal builderVersion', async () => {
    const { emitted } = renderComponent();

    await waitFor(() => {
      expect(createdElements).toHaveLength(1);
    });

    const element = createdElements[0];
    element.dispatchEvent(
      new CustomEvent('rulesChange', { detail: [xhbRulesPayload] })
    );

    await waitFor(() => {
      const actions = getLatestActions(emitted);
      expect(actions.isDisabled).toBe(false);
      expect(typeof actions.saveCallback).toBe('function');
    });

    const { saveCallback } = getLatestActions(emitted);
    await saveCallback();

    await waitFor(() => {
      expect(updateSegmentConditions).toHaveBeenCalledWith(
        'segment-id-1',
        [
          {
            condition: {
              uuid: 'UIA',
              frontend: true,
              vendor_condition_template_uuid: 'tmpl-1',
              vendor_condition_template_version_uuid: 'ver-1',
              steps: [
                {
                  type: 'existence',
                  step: 1,
                  external_id: 'has_email',
                  selected_option: 'is_not_null',
                },
              ],
            },
          },
        ],
        {
          builderVersion: 'horizontal',
          segment: expect.objectContaining({
            id: 'segment-id-1',
            name: 'Test Segment',
          }),
        }
      );
    });

    expect(mockAddToast).toHaveBeenCalledWith({
      title: 'Conditions saved successfully',
      variant: 'success',
    });
    expect(mockPush).toHaveBeenCalledWith({
      query: { action: SegmentActions.OVERVIEW },
    });
  });

  it('shows an error toast when updateSegmentConditions rejects', async () => {
    updateSegmentConditions.mockRejectedValue(new Error('network down'));
    const { emitted } = renderComponent();

    await waitFor(() => {
      expect(createdElements).toHaveLength(1);
    });

    createdElements[0].dispatchEvent(
      new CustomEvent('rulesChange', { detail: [xhbRulesPayload] })
    );

    await waitFor(() => {
      expect(getLatestActions(emitted).isDisabled).toBe(false);
    });

    await getLatestActions(emitted).saveCallback();

    await waitFor(() => {
      expect(mockAddToast).toHaveBeenCalledWith({
        title: 'Failed to save conditions',
        caption: 'network down',
        variant: 'error',
      });
    });

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows load error when XHB transport API is unavailable', async () => {
    delete window.XcsHorizontalBuilder;
    renderComponent({
      segment: { ...defaultProps.segment, rule: [] },
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Failed to load horizontal condition builder/i)
      ).toBeInTheDocument();
    });

    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Failed to load condition builder',
        variant: 'error',
      })
    );
  });
});
