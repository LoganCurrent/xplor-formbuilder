import { shallowMount } from '@vue/test-utils';
import RuleEnglishHybrid from '@/components/Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import { createDefaultMocks } from 'tests/test-helpers';

// Mock child components
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/RuleEnglish.vue',
  () => ({
    name: 'RuleEnglish',
    props: ['rule'],
    template: '<div class="mock-rule-english"></div>',
  })
);
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/RuleEnglish.vue',
  () => ({
    name: 'RuleEnglishUIA',
    props: ['rule'],
    template: '<div class="mock-rule-english-uia"></div>',
  })
);

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

function getMocksOpts({
  isUIAVendor = false,
  multivendorsupport = false,
} = {}) {
  const mocks = createDefaultMocks({
    getters: { isUIAVendor },
    featureFlags: { multivendorsupport },
  });
  mockStore = mocks.mocks.$store;
  return mocks;
}

describe('RuleEnglishHybrid.vue', () => {
  const defaultProps = {
    rule: { id: 123, text: 'Test rule' },
  };

  it('renders RuleEnglishUIA when isUIAVendor is true', () => {
    const mocksOpts = getMocksOpts({ isUIAVendor: true });
    const wrapper = shallowMount(RuleEnglishHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['RuleEnglish', 'RuleEnglishUIA'],
    });
    expect(wrapper.findComponent({ name: 'RuleEnglishUIA' }).exists()).toBe(
      true
    );
    expect(wrapper.findComponent({ name: 'RuleEnglish' }).exists()).toBe(false);
  });

  it('renders RuleEnglishUIA when featureFlags.multivendorsupport is true', () => {
    const mocksOpts = getMocksOpts({ multivendorsupport: true });
    const wrapper = shallowMount(RuleEnglishHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['RuleEnglish', 'RuleEnglishUIA'],
    });
    expect(wrapper.findComponent({ name: 'RuleEnglishUIA' }).exists()).toBe(
      true
    );
    expect(wrapper.findComponent({ name: 'RuleEnglish' }).exists()).toBe(false);
  });

  it('renders RuleEnglish when both flags are false', () => {
    const mocksOpts = getMocksOpts({});
    const wrapper = shallowMount(RuleEnglishHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['RuleEnglish', 'RuleEnglishUIA'],
    });
    expect(wrapper.findComponent({ name: 'RuleEnglish' }).exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'RuleEnglishUIA' }).exists()).toBe(
      false
    );
  });

  it('passes rule prop correctly to RuleEnglishUIA', () => {
    const mocksOpts = getMocksOpts({ isUIAVendor: true });
    const wrapper = shallowMount(RuleEnglishHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['RuleEnglish', 'RuleEnglishUIA'],
    });
    const uia = wrapper.findComponent({ name: 'RuleEnglishUIA' });
    expect(uia.props().rule).toEqual(defaultProps.rule);
  });

  it('passes rule prop correctly to RuleEnglish', () => {
    const mocksOpts = getMocksOpts({});
    const wrapper = shallowMount(RuleEnglishHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['RuleEnglish', 'RuleEnglishUIA'],
    });
    const rule = wrapper.findComponent({ name: 'RuleEnglish' });
    expect(rule.props().rule).toEqual(defaultProps.rule);
  });
});
