export const MILESTONE_RULE = {
  option: 'any',
  condition: {
    name: 'Milestone Visits',
    uuid: 'test-milestone-visit-rule-uuid',
    unique: true,
  },
  exclusion: 'any',
  locations: [],
  comparison: 'atLeast',
  first_bound: 2,
  home_option: 'any',
  second_bound: 2,
  home_exclusion: 'any',
  home_locations: [],
};

export const CONDITIONS_SIDEBAR_PROPS_DATA = {
  contact_list: {
    id: '123',
    rule: [MILESTONE_RULE],
  },
  enrollment: true,
  goalList: null,
  campaignItem: null,
};
