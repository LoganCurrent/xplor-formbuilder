import { nextTick } from 'vue';
import RemoveFromCampaignConfirmationModal from '@/components/Campaigns/Campaign/RemoveFromCampaignConfirmationModal.vue';
import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';

jest.mock('@/api', () => ({
  doNotDisturbUpdate: jest.fn(),
}));

describe('RemoveFromCampaignConfirmationModal.vue', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(RemoveFromCampaignConfirmationModal, {
      props: {
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'test campaign',
          account_id: 3495,
          no_entry_rule: 0,
          no_exit_rule: 1,
          metadata: {
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: '2023-05-24 20:56:10',
          created_at: '2023-05-24 20:12:06',
          updated_at: '2023-05-24 20:56:10',
          is_archived: 0,
          rule_id: 1156740,
          goals: [],
          total_goal: 6,
          skipped: 8,
        },
        selectedContacts: [
          {
            id: 123,
            uuid: '4028fac2-9b8b-4e23-bb69-09792223bf7c',
            first_name: 'Test',
            last_name: 'Testing',
            email: 'test@xplortechnologies.com',
            selected: true,
            unsubscribed_sms_at: null,
            unsubscribed_at: null,
            enrolled_at: '2025-04-03 10:21:20',
          },
        ],
        deleteFromCampaign: jest.fn(),
        loading: false,
      },
    });
  });

  it('renders modal with correct title and description', () => {
    // The title is now passed as a slot to ApolloModal, so we need to check the slot content
    expect(wrapper.text()).toContain('Remove From Automation Confirmation');
    expect(wrapper.text()).toContain('Select your desired removal option');

    const temporaryRemoveRadioButton = wrapper.find(
      '[data-test-temporary-remove-from-campaign-radio-button]'
    );
    expect(temporaryRemoveRadioButton.exists()).toBe(true);
    expect(temporaryRemoveRadioButton.text().replace(/\s\s+/g, ' ')).toBe(
      'Remove from automation now but allow re-entry if they meet the rules in the future'
    );
    expect(wrapper.vm.permanentlyRemove).toBe(false);

    const permanentlyRemoveRadioButton = wrapper.find(
      '[data-test-permanently-remove-from-campaign-radio-button]'
    );
    expect(permanentlyRemoveRadioButton.exists()).toBe(true);
    expect(permanentlyRemoveRadioButton.text().replace(/\s\s+/g, ' ')).toBe(
      'Remove from automation now and prevent the contact(s) from future automated re-entry'
    );
  });

  it('renders modal with correct checkbox', async () => {
    const checkbox = wrapper.find('xpl-checkbox');
    expect(checkbox.exists()).toBe(true);

    expect(checkbox.text().replace(/\s\s+/g, ' ')).toBe(
      "I acknowledge once a contact is removed, this action can't be undone"
    );
    expect(wrapper.vm.isChecked).toBe(false);
  });

  it('closes modal when cancel button is clicked', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find('[data-test-cancel-button]');
    await cancelButton.trigger('click');
    await nextTick();

    expect(mockEmit).toHaveBeenCalledWith(
      'remove_from_campaign_confirmation_modal.close'
    );
  });

  it('renders with CTA buttons', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find('[data-test-cancel-button]');
    expect(cancelButton.text()).toBe('Cancel');

    await cancelButton.trigger('click');
    expect(mockEmit).toHaveBeenCalledWith(
      'remove_from_campaign_confirmation_modal.close'
    );

    const continueButton = wrapper.find('[data-test-continue-button]');
    expect(continueButton.text()).toBe('Remove');
  });

  it('handles correct remove from campaign with first radio button selected', async () => {
    expect(
      wrapper.find('[data-test-continue-button]').attributes('disabled')
    ).toBe('true');

    wrapper.vm.isChecked = true;
    await nextTick();

    expect(
      wrapper.find('[data-test-continue-button]').attributes('disabled')
    ).toBe(undefined);

    const continueButton = wrapper.find('[data-test-continue-button]');
    await continueButton.trigger('click');
    await nextTick();

    expect(wrapper.vm.deleteFromCampaign).toHaveBeenCalledWith(false);
  });

  it('handles correct remove from campaign with second radio button selected', async () => {
    const permanentlyRemoveRadioButton = wrapper.find(
      '[data-test-permanently-remove-from-campaign-radio-button]'
    );
    await permanentlyRemoveRadioButton.trigger('click');
    await nextTick();

    expect(
      wrapper.find('[data-test-continue-button]').attributes('disabled')
    ).toBe('true');

    wrapper.vm.isChecked = true;
    await nextTick();

    expect(
      wrapper.find('[data-test-continue-button]').attributes('disabled')
    ).toBe(undefined);

    const continueButton = wrapper.find('[data-test-continue-button]');
    await continueButton.trigger('click');
    await nextTick();

    expect(wrapper.vm.deleteFromCampaign).toHaveBeenCalledWith(true);
  });

  it('shows loading state when loading is true', async () => {
    wrapper.setProps({
      loading: true,
    });
    await nextTick();

    const spinner = wrapper.find('.spinner');
    expect(spinner.exists()).toBe(true);
  });
});
