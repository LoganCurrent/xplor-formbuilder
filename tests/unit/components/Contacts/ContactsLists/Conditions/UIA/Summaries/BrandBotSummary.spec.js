import { shallowMount } from '@vue/test-utils';
import BrandBotSummary from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/BrandBotSummary.vue';

describe('BrandBotSummary', () => {
  // Mock moment to always return a fixed date string
  jest.mock('moment', () => () => ({
    format: () => 'Jan 1st 2020',
  }));

  it('renders membership summary when uuid matches', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d' },
          has_memberships: true,
          all_memberships: false,
          membership_type_option: 'any',
          membership_types: [{ id: 1, name: 'Gold' }],
          membership_status_option: 'any',
          membership_statuses: [{ id: 1, name: 'Active' }],
          membership_start_filter: 'since',
          membership_start_value: 10,
          selected_purchase_location_option: 'any',
        },
      },
    });
    expect(wrapper.text()).toContain('Customers Who Have / Do Not Have?');
    expect(wrapper.text()).toContain('Have the following');
    expect(wrapper.text()).toContain('Which Memberships?');
  });

  it('renders home location summary when uuid matches', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'e3d9c44d-a03c-4979-8a35-89c8003b2fb8' },
          exclusion: 'any',
          locations: [{ id: 1, name: 'Studio A' }],
        },
      },
    });
    expect(wrapper.text()).toContain('Which Home Location?');
    expect(wrapper.text()).toContain('Any of the following:');
    expect(wrapper.text()).toContain('Studio A');
  });

  it('renders milestone visits summary when uuid matches', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: '5005b33e-6ea6-45fc-affd-4b2f184efebf' },
          comparison: 'at least',
          first_bound: 5,
          second_bound: null,
          option: 'any',
          home_option: 'any',
        },
      },
    });
    expect(wrapper.text()).toContain('How Many Visits?');
    expect(wrapper.text()).toContain('At Which Location(s)?');
    expect(wrapper.text()).toContain('Any location in my account');
  });

  it('renders Number Of Visits summary with all visits', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: '6696ed9d-bacc-445e-a8fa-0866201ad53f' },
          count_comparison: 'exactly',
          first_bound: 3,
          second_bound: null,
          all_first_visits: true,
        },
      },
    });
    expect(wrapper.text()).toContain('How Many Visits?');
    expect(wrapper.text()).toContain('Exactly 3 visits');
    expect(wrapper.text()).toContain('All visits');
  });

  it('renders Last Visit summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c' },
          visit_only: true,
          timeframe_comparison: 'withinTheNext',
          timeframe_value: 10,
          include_all_visits: true,
        },
      },
    });
    expect(wrapper.text()).toContain('What Are You Looking For?');
    expect(wrapper.text()).toContain('Last Visit Only');
    expect(wrapper.text()).toContain('Within the next 10 days');
    expect(wrapper.text()).toContain('All visit types');
  });

  it('renders Has A Tag summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: '4d0702b6-53b4-4e51-ade3-dc9983c635ab' },
          have_tags: true,
          tag_option: 'specific',
          tag_exclusion: 'any',
          tags: [{ id: 1, name: 'VIP' }],
        },
      },
    });
    expect(wrapper.text()).toContain('Customers Who Have / Do Not Have?');
    expect(wrapper.text()).toContain('Have the following');
    expect(wrapper.text()).toContain('Which Tag?');
    expect(wrapper.text()).toContain('Any of the following:');
    expect(wrapper.text()).toContain('VIP');
  });

  it('renders unsubscribed summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'fake-uuid' },
          is_unsubscribed: true,
        },
      },
    });
    expect(wrapper.text()).toContain('Unsubscribed');
    expect(wrapper.text()).toContain('Yes');
  });

  it('renders gender summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'fake-uuid' },
          selected_genders: [{ gender: 'Female' }],
        },
      },
    });
    expect(wrapper.text()).toContain('Genders:');
    expect(wrapper.text()).toContain('Female');
  });

  it('renders (no summary yet) for unknown uuid', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'unknown-uuid' },
        },
      },
    });
    expect(wrapper.text()).toContain('(no summary yet)');
  });

  it('renders form and field summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'fake-uuid' },
          form: { name: 'Test Form' },
          field: { label: 'Test Field' },
        },
      },
    });
    expect(wrapper.text()).toContain('Form:');
    expect(wrapper.text()).toContain('Test Form');
    expect(wrapper.text()).toContain('Field:');
    expect(wrapper.text()).toContain('Test Field');
  });

  it('renders in_segment summary', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: 'fake-uuid' },
          in_segment: true,
          selected_segments: [{ id: 1, name: 'Segment 1' }],
        },
      },
    });
    expect(wrapper.text()).toContain('In Segments:');
    expect(wrapper.text()).toContain('Yes');
    expect(wrapper.text()).toContain('Segments:');
    expect(wrapper.text()).toContain('Segment 1');
  });

  it('renders interaction summary for InteractedWithEmail uuid', () => {
    const wrapper = shallowMount(BrandBotSummary, {
      propsData: {
        condition: {
          condition: { uuid: '9ebf3698-2407-4d70-97f1-afa09adddac9' },
          interacted: true,
          action: 'Opened',
          filtering: 'all',
          emails: [{ uuid: '1', name: 'Email 1' }],
        },
      },
    });
    expect(wrapper.text()).toContain('Interaction');
    expect(wrapper.text()).toContain('Has Interacted');
    expect(wrapper.text()).toContain('Action');
    expect(wrapper.text()).toContain('Opened');
    expect(wrapper.text()).toContain('Filtering');
    expect(wrapper.text()).toContain('All Emails');
  });
});
