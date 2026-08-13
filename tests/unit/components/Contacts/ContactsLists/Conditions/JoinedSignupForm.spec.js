import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import JoinedSignupForm from '@/components/Contacts/ContactLists/Conditions/JoinedSignupForm.vue';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getForms: jest.fn(() => Promise.resolve()),
}));

describe('JoinedSignupForm', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks({
      getters: {
        featureFlags: {
          newCustomAutomationSegment: false,
        },
      },
    });
  });

  afterEach(() => {
    wrapper?.unmount();
  });

  it('defaults to an empty forms array when forms data is missing', async () => {
    api.getForms.mockResolvedValue({});

    wrapper = shallowMount(JoinedSignupForm, {
      ...mocksOpts,
      propsData: {
        condition: { uuid: 'condition-1', name: 'Joined signup form' },
      },
    });

    await flushPromises();

    expect(wrapper.vm.forms).toEqual([]);
    expect(wrapper.vm.formChoices).toEqual([]);
  });

  it('builds form choices from API response data', async () => {
    const forms = [
      { uuid: 'form-1', name: 'Intro Form' },
      { uuid: 'form-2', name: 'Waiver Form' },
    ];
    api.getForms.mockResolvedValue({
      forms: {
        data: forms,
      },
    });

    wrapper = shallowMount(JoinedSignupForm, {
      ...mocksOpts,
      propsData: {
        condition: { uuid: 'condition-1', name: 'Joined signup form' },
      },
    });

    await flushPromises();

    expect(wrapper.vm.forms).toEqual(forms);
    expect(wrapper.vm.formChoices).toEqual([
      { label: 'Intro Form', value: forms[0] },
      { label: 'Waiver Form', value: forms[1] },
    ]);
  });
});
