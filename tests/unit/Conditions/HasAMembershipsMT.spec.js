import { mount, shallowMount } from '@vue/test-utils';
import { fireEvent, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import BooleanField from '@/components/Contacts/ContactLists/Conditions/Fields/BooleanField.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField.vue';
import HasAMembershipMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/HasAMembershipMT.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('ConditionContainer.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/memberships': {
        memberships: [
          {
            id: '1',
            name: 'Membership 1',
          },
          {
            id: '2',
            name: 'Membership 2',
          },
        ],
      },
      'accounts/marianatek/linked-locations': {
        locations: [
          {
            name: 'pig pilates',
            id: 4237,
          },
          {
            name: 'chicken yoga',
            id: 666,
          },
        ],
      },
      'accounts/marianatek/membership-statuses': {
        membership_statuses: {
          0: {
            id: 0,
            name: 'active',
          },
          1: {
            id: 1,
            name: 'frozen',
          },
          2: {
            id: 2,
            name: 'cancelled',
          },
        },
      },
    });

    mocksOpts = createDefaultMocks();

    wrapper = shallowMount(HasAMembershipMT, {
      propsData: {
        condition: { uuid: '123', name: 'Has A Membership', unique: true },
        editedRule: null,
        goalList: [],
      },
      ...mocksOpts,
      data() {
        return {
          hasMembership: true,
          allMembershipTypes: true,
          membershipTypeExclusionOption: 'any',
          statusExclusionOption: 'any',
          memberships: [],
          selectedMemberships: [],
          selectedStatuses: [],
          specificMembershipTypes: 'any',
          specificStatusTypes: 'specific',
          statusOptions: [],
          timeframeComparison: null,
          timeframeValue: 1,
          membershipPurchaseLocationOptions: [],
          selectedPurchaseLocations: [],
          purchaseLocationOption: 'any',
          excludedPurchaseLocationOption: 'any',
        };
      },
      computed: {
        showSaveButton: {
          get() {
            if (this.allMembershipTypes && !this.timeframeComparison) {
              return true;
            }
            if (!this.allMembershipTypes && !this.timeframeComparison) {
              return false;
            }
            return true;
          },
          set(allMembershipTypes) {
            this.allMembershipTypes = allMembershipTypes;
            this.timeframeComparison = null;
          },
        },
      },
    });
    EventBus.$emit.mockClear();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
  });

  it('renders the component correctly', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.condition-container').exists()).toBe(true);
  });

  it('renders BooleanField components with correct props', () => {
    const booleanFields = wrapper.findAllComponents(BooleanField);
    expect(booleanFields).toHaveLength(2);

    const firstFieldProps = booleanFields[0].props();
    expect(firstFieldProps.title).toBe('Customers Who Have / Do Not Have?');
    expect(firstFieldProps.yesText).toBe('Has');
    expect(firstFieldProps.noText).toBe('Does not have');

    const secondFieldProps = booleanFields[1].props();
    expect(secondFieldProps.title).toBe('Which Memberships?');
    expect(secondFieldProps.yesText).toBe('All active memberships');
    expect(secondFieldProps.noText).toBe('Specific membership(s)');
  });

  it('renders MultiSelectField components when `allMembershipTypes` is false', async () => {
    await wrapper.setData({ allMembershipTypes: false });
    const multiSelectFields = wrapper.findAllComponents(MultiSelectField);
    expect(multiSelectFields).toHaveLength(3);

    expect(multiSelectFields[0].props().title).toBe('Which Membership Types?');
    expect(multiSelectFields[1].props().title).toBe(
      'Which Membership Status(es)?'
    );
    expect(multiSelectFields[2].props().title).toBe(
      'Membership Purchase Location'
    );
  });

  it('renders TimeFrameField when `allMembershipTypes` is false', async () => {
    await wrapper.setData({ allMembershipTypes: false });
    const timeframeField = wrapper.findComponent(TimeFrameField);
    expect(timeframeField.exists()).toBe(true);
    expect(timeframeField.props().title).toBe(
      'When Did They Start Their Membership?'
    );
  });

  it('does not render MultiSelectField or TimeFrameField when `allMembershipTypes` is true', () => {
    const multiSelectFields = wrapper.findAllComponents(MultiSelectField);
    const timeframeField = wrapper.findComponent(TimeFrameField);
    expect(multiSelectFields).toHaveLength(0);
    expect(timeframeField.exists()).toBe(false);
  });

  it('does show save button if `timeframeComparison` is null', async () => {
    wrapper.vm.showSaveButton = true;
    await nextTick();
    const saveButton = wrapper.find('.save-condition-btn');
    expect(saveButton.exists()).toBe(true);
  });

  it('emits condition selection event with payload', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    wrapper.vm.commitCondition();

    expect(emitSpy).toHaveBeenCalledWith('conditions_selection.commit', {
      all_memberships: true,
      condition: { name: 'Has A Membership', unique: true, uuid: '123' },
      has_memberships: true,
      membership_start_filter: null,
      membership_start_value: 1,
      membership_status_exclusion: 'any',
      membership_status_option: 'specific',
      membership_statuses: [
        {
          id: 0,
          name: 'active',
        },
      ],
      membership_type_exclusion: 'any',
      membership_type_option: 'any',
      membership_types: [],
      selected_purchase_location_exclusion: 'any',
      selected_purchase_location_option: 'any',
      selected_purchase_locations: [],
    });
  });

  it('set correct value for status type when feature flag is turned on', async () => {
    wrapper.setData({
      allMembershipTypes: false,
    });
    await nextTick();
    expect(wrapper.vm.specificStatusTypes).toBe('specific');
    const newdStatusTypesComponent = wrapper.find(
      '[data-testid="new-membership-status-component"]'
    );
    expect(newdStatusTypesComponent.exists()).toBe(true);
  });

  describe('HasAMembershipMT.vue enabled button', () => {
    let integrationMount;

    beforeAll(() => {
      jest.clearAllMocks();
      wrapper.unmount();
    });

    afterEach(() => {
      integrationMount.unmount();
      integrationMount = undefined;
    });

    const defaultProps = {
      condition: {
        id: 1234,
        uuid: 'finished-credit-package-uuid',
        name: 'Finished a Credit Package',
        description: '',
        vendor: 'marianatek',
      },
      editedRule: null,
      cancelProps: { label: 'Back', onClick: jest.fn() },
    };

    const renderComponent = () => {
      const mocksOpts = createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      });
      integrationMount = mount(HasAMembershipMT, {
        attachTo: document.body,
        ...mocksOpts,
        props: defaultProps,
      });
      return integrationMount;
    };

    it('Renders enabled Save Condition button when all active membership is selected and Has/Does not have active membership is selected', async () => {
      renderComponent();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      await waitFor(() => {
        expect(saveBtn).not.toBeDisabled();
      });

      const hasRadio = await screen.findByLabelText('Has');
      expect(hasRadio).toBeChecked();

      const doesNotHaveRadio = await screen.findByLabelText('Does not have');
      fireEvent.click(doesNotHaveRadio);

      await waitFor(() => {
        expect(saveBtn).not.toBeDisabled();
      });

      const allActiveRadio = await screen.findByLabelText(
        'All active memberships'
      );
      expect(allActiveRadio).toBeChecked();
    });

    it('Renders enabled Save Condition button when all information for specific membership are selected', async () => {
      renderComponent();

      const specificOption = await screen.findByLabelText(
        'Specific membership(s)'
      );
      expect(specificOption).toBeInTheDocument();
      fireEvent.click(specificOption);

      await waitFor(() => {
        expect(
          screen.getByText('Which Membership Status(es)?')
        ).toBeInTheDocument();
      });
      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeDisabled();

      const anyMembershipType = await screen.findByLabelText(
        'Any membership type'
      );
      expect(anyMembershipType).toBeChecked();

      const relativeToToday = await screen.findByLabelText('Relative to today');
      fireEvent.click(relativeToToday);
      expect(saveBtn).toBeDisabled();

      const withinTheLast = await screen.findByLabelText('Within the last');
      fireEvent.click(withinTheLast);

      const anyLocation = await screen.findByLabelText(
        'Any location in my account'
      );
      expect(anyLocation).toBeChecked();

      await waitFor(() => {
        expect(saveBtn).not.toBeDisabled();
      });

      const specificLocation = await screen.findByLabelText(
        'Specific location(s) in my account'
      );
      fireEvent.click(specificLocation);
      await waitFor(() => {
        expect(saveBtn).toBeDisabled();
      });

      // Filterable ApolloSelect options are not reliably queryable in JSDOM (web components).
      // Selecting a location is equivalent to setting the bound merge-tag state.
      await flushPromises();
      await integrationMount.setData({
        selectedPurchaseLocations: [{ id: 666, name: 'chicken yoga' }],
      });
      await nextTick();

      await waitFor(() => {
        expect(saveBtn).not.toBeDisabled();
      });
    });
  });
});
