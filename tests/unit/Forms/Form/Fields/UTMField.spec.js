import { mount } from '@vue/test-utils';
import UTMField from '@/components/Forms/Form/Fields/UTMField.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('UTMField.vue', () => {
  let wrapper;
  const mocksOpts = createDefaultMocks();

  const mountComponent = (propsData = {}) => {
    return mount(UTMField, {
      ...mocksOpts,
      propsData: {
        fieldName: 'utm_campaign',
        fieldIndex: 0,
        placeholder: 'Campaign',
        locked: false,
        include: true,
        UTMCampaign: '',
        UTMMedium: '',
        UTMSource: '',
        ...propsData,
      },
    });
  };

  describe('validation regex', () => {
    it('does not show error for valid "alphanumeric with hyphen" input', async () => {
      wrapper = mountComponent();
      await nextTick();

      wrapper.vm.validateField('test-1', 'campaign');

      expect(wrapper.vm.fieldErrors.campaign).toBeFalsy();
    });

    it('shows error for invalid input "test." (period not allowed)', async () => {
      wrapper = mountComponent();
      await nextTick();

      wrapper.vm.validateField('test.', 'campaign');

      expect(wrapper.vm.fieldErrors.campaign).toBeTruthy();
    });
  });
});
