import { mount } from '@vue/test-utils';
import BulkActionBar from '@/components/Campaigns/Campaign/BulkActionBar.vue';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';

describe('BulkActionBar.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();

    wrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: false,
        hasContentItems: true,
      },
    });
  });

  it('renders properly with selected campaign count', () => {
    expect(wrapper.find('.selected-count').text()).toBe('5 Selected');
  });

  it('initializes with null filter values', () => {
    expect(wrapper.vm.filters).toEqual({
      sync_filter: null,
      access_filter: null,
      rule_status_filter: null,
      content_status_filter: null,
    });
  });

  it('updates filters when handleInputChange is called', async () => {
    const testValue = { value: 'test', label: 'Test' };
    await wrapper.vm.handleInputChange('sync_filter', testValue);

    expect(wrapper.vm.filters.sync_filter).toEqual(testValue);
  });

  it('clears filter when onFilterClear is called', async () => {
    const testValue = { value: 'test', label: 'Test' };
    await wrapper.vm.handleInputChange('sync_filter', testValue);

    await wrapper.vm.onFilterClear('sync_filter');

    expect(wrapper.vm.filters.sync_filter).toBeNull();
    expect(wrapper.emitted('filter-change')).toBeTruthy();
    expect(wrapper.emitted('filter-change')[1][0]).toEqual({
      filterKey: 'sync_filter',
      value: null,
    });
  });

  it('enables appropriate dropdowns when all selected accounts are synced', () => {
    // With hasUnsyncedAccounts = false, all dropdowns should be enabled
    const dropdowns = wrapper.findAllComponents({ name: 'ApolloSelect' });

    // All dropdowns should be enabled when accounts are synced
    for (let i = 0; i < dropdowns.length; i++) {
      const dropdown = dropdowns.at(i);
      expect(dropdown.props('disabled')).toBe(false);
    }

    // For sync_filter dropdown, 'rules_and_content', 'content_only', 'entry_rules_only', and 'exit_rules_only' should be enabled
    const syncFilterDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );

    if (syncFilterDropdown) {
      const syncOptions = syncFilterDropdown.props('choices');
      const rulesAndContentOption = syncOptions.find(function (opt) {
        return opt.value === 'rules_and_content';
      });
      const contentOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'content_only';
      });
      const entryRulesOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'entry_rules_only';
      });
      const exitRulesOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'exit_rules_only';
      });

      if (rulesAndContentOption && contentOnlyOption) {
        expect(rulesAndContentOption.disabled).toBe(false);
        expect(contentOnlyOption.disabled).toBe(false);
        expect(entryRulesOnlyOption.disabled).toBe(false);
        expect(exitRulesOnlyOption.disabled).toBe(false);
      }
    }
  });

  it('restricts dropdowns when unsynced accounts are selected', async () => {
    // Create a new wrapper with hasUnsyncedAccounts = true
    const unsyncedWrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: true,
        hasContentItems: true,
      },
    });

    const dropdowns = unsyncedWrapper.findAllComponents({
      name: 'ApolloSelect',
    });
    const configs = unsyncedWrapper.vm.dropdownConfigs;

    // Only sync_filter should be enabled, all others disabled
    for (let i = 0; i < dropdowns.length; i++) {
      const dropdown = dropdowns.at(i);
      const config = configs[i];
      if (config.modelKey === 'sync_filter') {
        expect(dropdown.props('disabled')).toBe(false);
      } else {
        expect(dropdown.props('disabled')).toBe(true);
      }
    }

    // For sync_filter dropdown, only 'rules_and_content' should be enabled
    const syncFilterDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );

    if (syncFilterDropdown) {
      const syncOptions = syncFilterDropdown.props('choices');
      const rulesAndContentOption = syncOptions.find(function (opt) {
        return opt.value === 'rules_and_content';
      });
      const contentOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'content_only';
      });
      const entryRulesOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'entry_rules_only';
      });
      const exitRulesOnlyOption = syncOptions.find(function (opt) {
        return opt.value === 'exit_rules_only';
      });

      if (rulesAndContentOption && contentOnlyOption) {
        expect(rulesAndContentOption.disabled).toBe(false);
        expect(contentOnlyOption.disabled).toBe(true);
        expect(entryRulesOnlyOption.disabled).toBe(true);
        expect(exitRulesOnlyOption.disabled).toBe(true);
      }
    }
  });

  it('passes correct props to ApolloSelect components', () => {
    const dropdowns = wrapper.findAllComponents({ name: 'ApolloSelect' });

    for (let i = 0; i < dropdowns.length; i++) {
      const dropdown = dropdowns.at(i);
      const config = wrapper.vm.dropdownConfigs[i];
      expect(dropdown.props()).toMatchObject({
        placeholder: config.placeholder,
        choices: config.options,
        // disabled is config.disabled || isDisabled, which resolves to false when both are falsy
        disabled: config.disabled || false,
      });
    }
  });

  it('does not apply width of 133px to the input', () => {
    const input = wrapper.find('input');
    const computedStyle = window.getComputedStyle(input.element);
    expect(computedStyle.width).not.toBe('133px');
  });

  it('displays correct labels in dropdown options', () => {
    const dropdowns = wrapper.findAllComponents({ name: 'ApolloSelect' });

    // Test Sync Options dropdown
    const syncDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );

    if (syncDropdown) {
      const syncOptions = syncDropdown.props('choices');
      const expectedSyncLabels = [
        'Rules and Content',
        'Entry Rules Only',
        'Exit Rules Only',
        'Content Only',
      ];

      expectedSyncLabels.forEach((expectedLabel) => {
        const option = syncOptions.find((opt) => opt.label === expectedLabel);
        expect(option).toBeDefined();
        expect(option.label).toBe(expectedLabel);
      });
    }

    // Test Access Types dropdown
    const accessDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Change Access'
    );

    if (accessDropdown) {
      const accessOptions = accessDropdown.props('choices');
      const expectedAccessLabels = [
        'View only',
        'Rules only',
        'Content Only',
        'Full Edit Access',
      ];

      expectedAccessLabels.forEach((expectedLabel) => {
        const option = accessOptions.find((opt) => opt.label === expectedLabel);
        expect(option).toBeDefined();
        expect(option.label).toBe(expectedLabel);
      });
    }

    // Test Rule Status dropdown (Set Live)
    const ruleStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Set Live'
    );

    if (ruleStatusDropdown) {
      const ruleStatusOptions = ruleStatusDropdown.props('choices');
      const expectedRuleStatusLabels = [
        'Set Rules and Content live',
        'Set Rules live',
        'Set Content live',
      ];

      expectedRuleStatusLabels.forEach((expectedLabel) => {
        const option = ruleStatusOptions.find(
          (opt) => opt.label === expectedLabel
        );
        expect(option).toBeDefined();
        expect(option.label).toBe(expectedLabel);
      });
    }

    // Test Content Status dropdown (Pause)
    const contentStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Pause'
    );

    if (contentStatusDropdown) {
      const contentStatusOptions = contentStatusDropdown.props('choices');
      const expectedContentStatusLabels = [
        'Pause Rules and Content',
        'Pause Content only',
      ];

      expectedContentStatusLabels.forEach((expectedLabel) => {
        const option = contentStatusOptions.find(
          (opt) => opt.label === expectedLabel
        );
        expect(option).toBeDefined();
        expect(option.label).toBe(expectedLabel);
      });
    }
  });
  it('disables content options when hasContentItems is false', () => {
    const noContentWrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: false,
        hasContentItems: false,
      },
    });

    const dropdowns = noContentWrapper.findAllComponents({
      name: 'ApolloSelect',
    });

    // Check sync_filter dropdown
    const syncFilterDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );
    if (syncFilterDropdown) {
      const syncOptions = syncFilterDropdown.props('choices');
      const contentOnlyOption = syncOptions.find(
        (opt) => opt.value === 'content_only'
      );
      expect(contentOnlyOption.disabled).toBe(true);
    }

    // Check rule_status_filter dropdown
    const ruleStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Set Live'
    );
    if (ruleStatusDropdown) {
      const ruleOptions = ruleStatusDropdown.props('choices');
      const contentOption = ruleOptions.find((opt) => opt.value === 'content');
      expect(contentOption.disabled).toBe(true);
    }

    // Check content_status_filter dropdown
    const contentStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Pause'
    );
    if (contentStatusDropdown) {
      const contentOptions = contentStatusDropdown.props('choices');
      const contentOption = contentOptions.find(
        (opt) => opt.value === 'content'
      );
      expect(contentOption.disabled).toBe(true);
    }
  });

  it('enables content options when hasContentItems is true', () => {
    const withContentWrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: false,
        hasContentItems: true,
      },
    });

    const dropdowns = withContentWrapper.findAllComponents({
      name: 'ApolloSelect',
    });

    // Check sync_filter dropdown
    const syncFilterDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );
    if (syncFilterDropdown) {
      const syncOptions = syncFilterDropdown.props('choices');
      const contentOnlyOption = syncOptions.find(
        (opt) => opt.value === 'content_only'
      );
      // When hasContentItems is true, disabled should be falsy (false or undefined)
      expect(contentOnlyOption.disabled).toBeFalsy();
    }

    // Check rule_status_filter dropdown
    const ruleStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Set Live'
    );
    if (ruleStatusDropdown) {
      const ruleOptions = ruleStatusDropdown.props('choices');
      const contentOption = ruleOptions.find((opt) => opt.value === 'content');
      // When hasContentItems is true, disabled should be falsy (false or undefined)
      expect(contentOption.disabled).toBeFalsy();
    }

    // Check content_status_filter dropdown
    const contentStatusDropdown = findWrapperMatching(
      dropdowns,
      (dropdown) => dropdown.props('placeholder') === 'Pause'
    );
    if (contentStatusDropdown) {
      const contentOptions = contentStatusDropdown.props('choices');
      const contentOption = contentOptions.find(
        (opt) => opt.value === 'content'
      );
      // When hasContentItems is true, disabled should be falsy (false or undefined)
      expect(contentOption.disabled).toBeFalsy();
    }
  });

  it('prioritizes hasUnsyncedAccounts over hasContentItems for sync_filter options', () => {
    const wrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: true,
        hasContentItems: false,
      },
    });

    const syncFilterDropdown = findWrapperMatching(
      wrapper.findAllComponents({ name: 'ApolloSelect' }),
      (dropdown) => dropdown.props('placeholder') === 'Sync Options'
    );

    if (syncFilterDropdown) {
      const syncOptions = syncFilterDropdown.props('choices');
      const rulesAndContentOption = syncOptions.find(
        (opt) => opt.value === 'rules_and_content'
      );
      const contentOnlyOption = syncOptions.find(
        (opt) => opt.value === 'content_only'
      );
      const entryRulesOnlyOption = syncOptions.find(
        (opt) => opt.value === 'entry_rules_only'
      );
      const exitRulesOnlyOption = syncOptions.find(
        (opt) => opt.value === 'exit_rules_only'
      );

      expect(rulesAndContentOption.disabled).toBe(false);
      expect(contentOnlyOption.disabled).toBe(true);
      expect(entryRulesOnlyOption.disabled).toBe(true);
      expect(exitRulesOnlyOption.disabled).toBe(true);
    }
  });

  it('displays ACCESS_TYPES options in correct order by ID', () => {
    const wrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 5,
        hasUnsyncedAccounts: false,
        hasContentItems: true,
      },
    });

    const accessDropdown = findWrapperMatching(
      wrapper.findAllComponents({ name: 'ApolloSelect' }),
      (dropdown) => dropdown.props('placeholder') === 'Change Access'
    );

    if (accessDropdown) {
      const accessOptions = accessDropdown.props('choices');

      // Check that options are in ascending order by ID
      for (let i = 0; i < accessOptions.length - 1; i++) {
        const currentOption = accessOptions[i];
        const nextOption = accessOptions[i + 1];
        expect(currentOption.id).toBeLessThan(nextOption.id);
      }

      // Verify specific order matches ACCESS_TYPES constant
      expect(accessOptions[0].value).toBe('sync_lock');
      expect(accessOptions[1].value).toBe('rules_only');
      expect(accessOptions[2].value).toBe('sync_unlock');
      expect(accessOptions[3].value).toBe('standard');
    }
  });

  it('defaults hasContentItems to false when not provided', () => {
    const defaultWrapper = mount(BulkActionBar, {
      ...mocksOpts,
      propsData: {
        selectedCampaignCount: 3,
        hasUnsyncedAccounts: false,
      },
    });

    expect(defaultWrapper.props('hasContentItems')).toBe(false);
  });
});
