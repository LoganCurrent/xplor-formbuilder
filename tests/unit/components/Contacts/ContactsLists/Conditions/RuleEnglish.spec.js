import { mount } from '@vue/test-utils';
import RuleEnglish from '@/components/Contacts/ContactLists/Conditions/RuleEnglish.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('RuleEnglish.vue — Abandoned a Landing Page condition', () => {
  const ABANDONED_LANDING_PAGE_UUID = 'c9187025-81e2-4475-b469-cdc054a156a6';

  function mountWithCondition(condition) {
    const mocksOpts = createDefaultMocks({});
    return mount(RuleEnglish, {
      ...mocksOpts,
      propsData: {
        rule: [
          {
            __id: 'cond-1',
            condition: {
              uuid: ABANDONED_LANDING_PAGE_UUID,
              name: 'Abandoned a Landing Page',
            },
            ...condition,
          },
        ],
      },
    });
  }

  it('displays a correctly-spelled "Abandoned:" label and "Has" value when the legacy abandonned field is true', () => {
    const wrapper = mountWithCondition({ abandonned: true });

    const text = wrapper.text();
    expect(text).toContain('Abandoned:');
    expect(text).not.toContain('Abandonned');
    expect(text).toContain('Has');
    expect(text).not.toContain('Hae');
  });

  it('displays "Has Not" when the legacy abandonned field is false', () => {
    const wrapper = mountWithCondition({ abandonned: false });

    const text = wrapper.text();
    expect(text).toContain('Abandoned:');
    expect(text).not.toContain('Abandonned');
    expect(text).toContain('Has Not');
    expect(text).not.toContain('Hae');
  });

  it('displays a correctly-spelled "Abandoned:" label and "Has"/"Has Not" for the new abandoned field', () => {
    const wrapper = mountWithCondition({ abandoned: true });

    const text = wrapper.text();
    expect(text).toContain('Abandoned:');
    expect(text).not.toContain('Abandonned');
    expect(text).toContain('Has');
    expect(text).not.toContain('Hae');
  });
});
