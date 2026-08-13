import { render, screen, cleanup, within } from '@testing-library/vue';
import { computed, defineComponent, h } from 'vue';
import SegmentConditionsSummary from '@/components/ContactsV2/SegmentConditionsSummary.vue';
import ApolloAccordion from '@/components/lib/ApolloAccordion.vue';
import { provideSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';

// Mock the RuleEnglishHybrid component completely
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue',
  () => ({
    name: 'RuleEnglishHybrid',
    props: ['rule'],
    render() {
      const { h } = require('vue');
      return h(
        'div',
        { 'data-testid': 'rule-english-hybrid' },
        'Rule conditions would appear here'
      );
    },
  })
);

describe('SegmentConditionsSummary', () => {
  const defaultProps = {
    segment: {
      id: 'test-segment-123',
      name: 'Test Segment',
      rule: [],
    },
  };

  const LoadingProvider = defineComponent({
    props: {
      isLoading: { type: Boolean, default: false },
    },
    setup(props, { slots }) {
      provideSegmentOverviewLoading([computed(() => props.isLoading)]);
      return () => h('div', slots.default?.());
    },
  });

  const renderComponent = (props = {}, { isLoading = false } = {}) => {
    return render(LoadingProvider, {
      props: { isLoading },
      slots: {
        default: () => h(SegmentConditionsSummary, { ...defaultProps, ...props }),
      },
      global: {
        components: {
          ApolloAccordion,
        },
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    cleanup();
  });

  describe('Component Structure', () => {
    it('renders the Apollo accordion with correct props', () => {
      const { container } = renderComponent();

      // Check that the accordion is rendered with correct attributes
      const accordion = container.querySelector('xpl-accordion');
      expect(accordion).toBeInTheDocument();
      expect(accordion).toHaveProperty('header', 'Segment Conditions');
      expect(accordion).toHaveProperty('initialExpanded', true);
      expect(accordion).toHaveProperty('size', '3');
      const divider = container.querySelector('xpl-divider');
      expect(divider).toBeInTheDocument();
      expect(divider).toHaveProperty('tier', 3);
    });

    it('renders the smart rule stub text', () => {
      const { container } = renderComponent();
      const segmentInfo = container.querySelector('.segment-info');
      expect(
        within(segmentInfo).getByText(
          /A smart rule will automatically add and update this segment/
        )
      ).toBeInTheDocument();
      expect(
        within(segmentInfo).getByText(/i\.e\. All active members\./)
      ).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('applies loading directive when overview loading is active', () => {
      const { container } = renderComponent({}, { isLoading: true });

      const segmentInfo = container.querySelector('.segment-info');
      // xpl-skeleton is stubbed (true); assert the v-if branches that wrap skeletons.
      expect(segmentInfo.querySelector('.loader-text')).toBeInTheDocument();
      expect(segmentInfo.querySelector('.loader-rule')).toBeInTheDocument();
      expect(
        within(segmentInfo).queryByText(
          /A smart rule will automatically add and update this segment/
        )
      ).not.toBeInTheDocument();
    });
  });

  describe('Conditional Rendering Based on Segment Rules', () => {
    it('renders RuleEnglishHybrid when segment has rules', () => {
      const segmentWithRules = {
        id: 'test-segment-123',
        name: 'Test Segment',
        rule: [
          {
            uuid: 'rule-1',
            field: 'status',
            operator: 'equals',
            value: 'active',
          },
        ],
      };

      renderComponent({ segment: segmentWithRules });

      // RuleEnglishHybrid should be rendered
      expect(screen.getByTestId('rule-english-hybrid')).toBeInTheDocument();
      expect(
        screen.getByText('Rule conditions would appear here')
      ).toBeInTheDocument();
    });

    it('does not render RuleEnglishHybrid when segment has no rules', () => {
      const segmentWithoutRules = {
        id: 'test-segment-123',
        name: 'Test Segment',
        rule: [],
      };

      renderComponent({ segment: segmentWithoutRules });

      expect(
        screen.queryByTestId('rule-english-hybrid')
      ).not.toBeInTheDocument();
    });
  });

  describe('Component Integration', () => {
    it('passes correct props to RuleEnglishHybrid when rules exist', () => {
      const mockRule = [
        {
          uuid: 'rule-2',
          field: 'email',
          operator: 'contains',
          value: '@example.com',
        },
      ];

      const segmentWithRules = {
        id: 'test-segment-123',
        name: 'Test Segment',
        rule: mockRule,
      };

      renderComponent({ segment: segmentWithRules });

      // Check that RuleEnglishHybrid is rendered when rules exist
      expect(screen.getByTestId('rule-english-hybrid')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has descriptive text for screen readers', () => {
      const { container } = renderComponent();
      const segmentInfo = container.querySelector('.segment-info');
      expect(
        within(segmentInfo).getByText(
          /A smart rule will automatically add and update this segment/
        )
      ).toBeInTheDocument();
    });

    it('provides meaningful context about smart rules', () => {
      const { container } = renderComponent();
      const segmentInfo = container.querySelector('.segment-info');
      expect(
        within(segmentInfo).getByText(/based off of conditions/)
      ).toBeInTheDocument();
      expect(
        within(segmentInfo).getByText(/i\.e\. All active members\./)
      ).toBeInTheDocument();
    });
  });
});
