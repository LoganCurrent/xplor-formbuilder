import { mount } from '@vue/test-utils';
import GlobalRuleHeader from '@/components/Global/GlobalRuleHeader';
describe('GlobalRuleHeader.vue', () => {
  it('Sanity test', () => {
    expect(true).toBe(true);
  });
  it('Renders properly  ', () => {
    const wrapper = mount(GlobalRuleHeader, {
      propsData: {
        ruleName: '',
      },
    });
    expect(wrapper.find('.enrollment-rule-header-container').exists()).toBe(
      true
    );
    expect(wrapper.find('.cancel-btn').exists()).toBe(true);
    expect(wrapper.find('.header-inner-icon').exists()).toBe(true);
    expect(wrapper.findAll('img').at(0).attributes('src')).toBe(
      'https://assets.brandbot.com/public/icons/conditions/rule-icon-blue.svg'
    );
  });
});
