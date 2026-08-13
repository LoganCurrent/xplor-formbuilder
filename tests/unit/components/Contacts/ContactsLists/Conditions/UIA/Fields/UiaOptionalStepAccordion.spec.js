import { mount } from '@vue/test-utils';
import UiaOptionalStepAccordion from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/UiaOptionalStepAccordion.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('UiaOptionalStepAccordion.vue', () => {
  const mountAccordion = (
    props = {},
    slotContent = '<p class="slot-content">Field</p>'
  ) => {
    const base = createDefaultMocks();
    return mount(UiaOptionalStepAccordion, {
      props: {
        stepName: 'At which location?',
        displayStepNumber: 3,
        included: false,
        ...props,
      },
      slots: { default: slotContent },
      global: {
        ...base.global,
        stubs: {
          ...base.global.stubs,
          ApolloCheckbox: {
            name: 'ApolloCheckbox',
            template:
              '<input type="checkbox" class="apollo-checkbox-stub" :checked="modelValue" @change="$emit(\'update:modelValue\', $event.target.checked)" />',
            props: { modelValue: Boolean },
          },
        },
      },
    });
  };

  it('renders step badge and step title with inclusion checkbox', () => {
    const wrapper = mountAccordion();

    expect(wrapper.find('.optional-step-accordion').exists()).toBe(true);
    expect(wrapper.find('.field-step').text()).toBe('3');
    expect(wrapper.find('.optional-step-accordion__title').text()).toBe(
      'At which location?'
    );
    expect(wrapper.find('.apollo-checkbox-stub').exists()).toBe(true);
    expect(wrapper.find('.apollo-accordion-stub').exists()).toBe(false);
  });

  it('hides slot content and greys out row when not included', () => {
    const wrapper = mountAccordion({ included: false });

    expect(wrapper.find('.optional-step-accordion--inactive').exists()).toBe(
      true
    );
    expect(wrapper.find('.slot-content').exists()).toBe(false);
  });

  it('shows slot content when included is true', () => {
    const wrapper = mountAccordion(
      { included: true },
      '<span class="embedded-field">Radio options</span>'
    );

    expect(wrapper.find('.optional-step-accordion--inactive').exists()).toBe(
      false
    );
    expect(wrapper.find('.embedded-field').text()).toBe('Radio options');
  });

  it('emits update:included when checkbox is toggled', async () => {
    const wrapper = mountAccordion({ included: false });

    await wrapper.find('.apollo-checkbox-stub').setValue(true);

    expect(wrapper.emitted('update:included')).toEqual([[true]]);
  });

  it('emits update:included when inactive card is clicked', async () => {
    const wrapper = mountAccordion({ included: false });

    await wrapper.find('.card-condition').trigger('click');

    expect(wrapper.emitted('update:included')).toEqual([[true]]);
  });
});
