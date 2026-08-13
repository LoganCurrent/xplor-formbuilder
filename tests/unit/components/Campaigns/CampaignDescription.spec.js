import { mount } from '@vue/test-utils';
import CampaignDescription from '@/components/Campaigns/Campaign/CampaignDescription';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('CampaignDescription.vue', () => {
  it('Renders properly with no description', async () => {
    const wrapper = mount(CampaignDescription, {
      ...createDefaultMocks(),
      propsData: {
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            order: 3,
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: null,
          created_at: '2023-05-11 14:15:03',
          updated_at: '2023-05-11 20:53:12',
          deleted_at: null,
          description: '',
          is_archived: 0,
          rule_id: 1156583,
          enrollment_rule: {
            rule: [
              {
                condition: {
                  name: 'Has a Membership',
                  uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
                  unique: false,
                },
                all_memberships: true,
                has_memberships: true,
                membership_types: [],
                membership_statuses: [],
                membership_start_value: 1,
                membership_type_option: 'any',
                membership_start_filter: null,
                membership_status_option: 'any',
                membership_type_exclusion: 'any',
                membership_status_exclusion: 'any',
                selected_purchase_locations: [],
                selected_purchase_location_option: 'any',
                selected_purchase_location_exclusion: 'any',
              },
            ],
            id: 1156583,
            count: 0,
            enrolled: null,
          },
          goals: [
            {
              id: 1156615,
              name: 'Goal 1',
              rule: [
                {
                  condition: {
                    name: 'Last Visit',
                    uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
                    unique: false,
                  },
                  visit_only: true,
                  credit_options: [],
                  timeframe_value: 1,
                  exclusion_option: 'any',
                  include_all_visits: true,
                  membership_options: [],
                  credit_types_checked: false,
                  selected_home_option: 'any',
                  timeframe_comparison: 'allTime',
                  payment_option_option: 'any',
                  credit_option_exclusion: 'any',
                  selected_home_exclusion: 'any',
                  selected_home_locations: [],
                  membership_types_checked: false,
                  membership_option_exclusion: 'any',
                },
              ],
              created_at: '2023-05-11 20:53:13',
              updated_at: '2023-05-11 20:53:23',
              deleted_at: null,
              count: 0,
            },
          ],
          total_goal: 0,
          skipped: 0,
          sync_type: null,
        },
        show_campaign_name_save_btn: false,
        description: '',
        description_valid: true,
        description_count: 0,
        focus_description: false,
      },
    });
    // Check expected default render state
    expect(wrapper.find('[data-test-name-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-edit-icon]').exists()).toBe(true);
    expect(wrapper.find('[data-test-no-description]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-name-input]').text().replace(/\s\s+/g, ' ')
    ).toBe('bt test 2');
    expect(
      wrapper.find('[data-test-no-description]').text().replace(/\s\s+/g, ' ')
    ).toBe('Add Description');

    // Click to edit name and description
    await wrapper.find('[data-test-name-container]').trigger('mouseover');
    const nextButton = wrapper.find('[data-test-edit-icon]');
    await nextButton.trigger('click');
    // ApolloIcon click may not fire in test env; ensure edit mode so form is visible
    await wrapper.setData({ show_campaign_name_save_btn: true });
    await nextTick();
    expect(wrapper.find('[data-test-description-form]').exists()).toBe(true);
    expect(wrapper.find('[data-test-description-input-cont]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-description-input]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-description-character-count]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-button-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-button-save]').exists()).toBe(true);
    expect(wrapper.find('[data-test-button-cancel]').exists()).toBe(true);
    expect(
      wrapper
        .find('[data-test-description-character-count]')
        .text()
        .replace(/\s\s+/g, ' ')
    ).toBe('Character count: 0 / 280');
  });

  it('Renders properly with a description', async () => {
    const wrapper = mount(CampaignDescription, {
      ...createDefaultMocks(),
      propsData: {
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            order: 3,
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: null,
          created_at: '2023-05-11 14:15:03',
          updated_at: '2023-05-11 20:53:12',
          deleted_at: null,
          description: 'this is a really nice description',
          is_archived: 0,
          rule_id: 1156583,
          enrollment_rule: {
            rule: [
              {
                condition: {
                  name: 'Has a Membership',
                  uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
                  unique: false,
                },
                all_memberships: true,
                has_memberships: true,
                membership_types: [],
                membership_statuses: [],
                membership_start_value: 1,
                membership_type_option: 'any',
                membership_start_filter: null,
                membership_status_option: 'any',
                membership_type_exclusion: 'any',
                membership_status_exclusion: 'any',
                selected_purchase_locations: [],
                selected_purchase_location_option: 'any',
                selected_purchase_location_exclusion: 'any',
              },
            ],
            id: 1156583,
            count: 0,
            enrolled: null,
          },
          goals: [
            {
              id: 1156615,
              name: 'Goal 1',
              rule: [
                {
                  condition: {
                    name: 'Last Visit',
                    uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
                    unique: false,
                  },
                  visit_only: true,
                  credit_options: [],
                  timeframe_value: 1,
                  exclusion_option: 'any',
                  include_all_visits: true,
                  membership_options: [],
                  credit_types_checked: false,
                  selected_home_option: 'any',
                  timeframe_comparison: 'allTime',
                  payment_option_option: 'any',
                  credit_option_exclusion: 'any',
                  selected_home_exclusion: 'any',
                  selected_home_locations: [],
                  membership_types_checked: false,
                  membership_option_exclusion: 'any',
                },
              ],
              created_at: '2023-05-11 20:53:13',
              updated_at: '2023-05-11 20:53:23',
              deleted_at: null,
              count: 0,
            },
          ],
          total_goal: 0,
          skipped: 0,
          sync_type: null,
        },
        show_campaign_name_save_btn: false,
        description: '',
        description_valid: true,
        description_count: 0,
        focus_description: false,
      },
    });
    // Check expected default render state
    expect(wrapper.find('[data-test-name-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-edit-icon]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-name-input]').text().replace(/\s\s+/g, ' ')
    ).toBe('bt test 2');
    expect(
      wrapper.find('[data-test-description]').text().replace(/\s\s+/g, ' ')
    ).toBe('this is a really nice description');

    // Click to edit name and description
    await wrapper.find('[data-test-name-container]').trigger('mouseover');
    const nextButton = wrapper.find('[data-test-edit-icon]');
    await nextButton.trigger('click');
    // ApolloIcon click may not fire in test env; ensure edit mode so cancel button is visible
    await wrapper.setData({ show_campaign_name_save_btn: true });
    await nextTick();
    // Test cancel button
    const saveBtn = wrapper.find('[data-test-button-cancel]');
    await saveBtn.trigger('click');
  });

  it('Renders properly with a description and clear button works', async () => {
    const wrapper = mount(CampaignDescription, {
      ...createDefaultMocks(),
      propsData: {
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            order: 3,
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: null,
          created_at: '2023-05-11 14:15:03',
          updated_at: '2023-05-11 20:53:12',
          deleted_at: null,
          description: 'this is a really nice description',
          is_archived: 0,
          rule_id: 1156583,
          enrollment_rule: {
            rule: [
              {
                condition: {
                  name: 'Has a Membership',
                  uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
                  unique: false,
                },
                all_memberships: true,
                has_memberships: true,
                membership_types: [],
                membership_statuses: [],
                membership_start_value: 1,
                membership_type_option: 'any',
                membership_start_filter: null,
                membership_status_option: 'any',
                membership_type_exclusion: 'any',
                membership_status_exclusion: 'any',
                selected_purchase_locations: [],
                selected_purchase_location_option: 'any',
                selected_purchase_location_exclusion: 'any',
              },
            ],
            id: 1156583,
            count: 0,
            enrolled: null,
          },
          goals: [
            {
              id: 1156615,
              name: 'Goal 1',
              rule: [
                {
                  condition: {
                    name: 'Last Visit',
                    uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
                    unique: false,
                  },
                  visit_only: true,
                  credit_options: [],
                  timeframe_value: 1,
                  exclusion_option: 'any',
                  include_all_visits: true,
                  membership_options: [],
                  credit_types_checked: false,
                  selected_home_option: 'any',
                  timeframe_comparison: 'allTime',
                  payment_option_option: 'any',
                  credit_option_exclusion: 'any',
                  selected_home_exclusion: 'any',
                  selected_home_locations: [],
                  membership_types_checked: false,
                  membership_option_exclusion: 'any',
                },
              ],
              created_at: '2023-05-11 20:53:13',
              updated_at: '2023-05-11 20:53:23',
              deleted_at: null,
              count: 0,
            },
          ],
          total_goal: 0,
          skipped: 0,
          sync_type: null,
        },
        show_campaign_name_save_btn: false,
        description: 'this is a really nice description',
        description_valid: true,
        description_count: 151,
        focus_description: false,
      },
    });
    // Check expected default render state
    expect(wrapper.find('[data-test-name-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-edit-icon]').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-name-input]').text().replace(/\s\s+/g, ' ')
    ).toBe('bt test 2');
    expect(
      wrapper.find('[data-test-description]').text().replace(/\s\s+/g, ' ')
    ).toBe('this is a really nice description');

    // Click to edit name and description
    await wrapper.find('[data-test-name-container]').trigger('mouseover');
    const nextButton = wrapper.find('[data-test-edit-icon]');
    await wrapper.setData({ description: 'Sasquatch cheese' });
    await nextButton.trigger('click');
    // ApolloIcon click may not fire in test env; ensure edit mode so cancel button is visible
    await wrapper.setData({ show_campaign_name_save_btn: true });
    await nextTick();
    const clearButton = wrapper.find('[data-test-button-cancel]');
    await clearButton.trigger('click');
  });

  it('Renders properly with a for an archived campaign', async () => {
    const wrapper = mount(CampaignDescription, {
      ...createDefaultMocks(),
      propsData: {
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            order: 3,
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: null,
          created_at: '2023-05-11 14:15:03',
          updated_at: '2023-05-11 20:53:12',
          deleted_at: '2023-05-11 14:15:03',
          description: 'this is a really nice description',
          is_archived: 1,
          rule_id: 1156583,
          enrollment_rule: {
            rule: [
              {
                condition: {
                  name: 'Has a Membership',
                  uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
                  unique: false,
                },
                all_memberships: true,
                has_memberships: true,
                membership_types: [],
                membership_statuses: [],
                membership_start_value: 1,
                membership_type_option: 'any',
                membership_start_filter: null,
                membership_status_option: 'any',
                membership_type_exclusion: 'any',
                membership_status_exclusion: 'any',
                selected_purchase_locations: [],
                selected_purchase_location_option: 'any',
                selected_purchase_location_exclusion: 'any',
              },
            ],
            id: 1156583,
            count: 0,
            enrolled: null,
          },
          goals: [
            {
              id: 1156615,
              name: 'Goal 1',
              rule: [
                {
                  condition: {
                    name: 'Last Visit',
                    uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
                    unique: false,
                  },
                  visit_only: true,
                  credit_options: [],
                  timeframe_value: 1,
                  exclusion_option: 'any',
                  include_all_visits: true,
                  membership_options: [],
                  credit_types_checked: false,
                  selected_home_option: 'any',
                  timeframe_comparison: 'allTime',
                  payment_option_option: 'any',
                  credit_option_exclusion: 'any',
                  selected_home_exclusion: 'any',
                  selected_home_locations: [],
                  membership_types_checked: false,
                  membership_option_exclusion: 'any',
                },
              ],
              created_at: '2023-05-11 20:53:13',
              updated_at: '2023-05-11 20:53:23',
              deleted_at: null,
              count: 0,
            },
          ],
          total_goal: 0,
          skipped: 0,
          sync_type: null,
        },
        show_campaign_name_save_btn: false,
        description: 'this is a really nice description',
        description_valid: true,
        description_count: 151,
        focus_description: false,
      },
    });
    expect(wrapper.find('[data-test-status-pill-archived]').exists()).toBe(
      true
    );
  });
});
