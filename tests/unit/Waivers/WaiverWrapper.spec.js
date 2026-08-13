// write a waiver test

import WaiverWrapper from '@/components/Waivers/WaiverWrapper.vue';
import { mount } from '@vue/test-utils';
import waiver from 'tests/mock-data/waivers';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/store', () => ({
  getters: {
    featureFlags: {},
    isHQ: true,
  },
}));

jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

jest.mock('@/api', () => ({ getForm: jest.fn() }));

describe('WaiverWrapper.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  api.getForm.mockResolvedValue({ form: { ...waiver } });
  console.error = jest.fn();
  it('renders correct content when activeTab is passed', async () => {
    const wrapper = mount(WaiverWrapper, {
      ...mocksOpts,
      propsData: {
        uuid: waiver.uuid,
      },
    });

    await flushPromises();
    expect(wrapper.find('[data-test-waiver-builder]').exists()).toBe(true);
    await wrapper.findAll('.link').at(5).trigger('click');
    expect(wrapper.find('[data-test-waiver-hqsync-manager]').exists()).toBe(
      true
    );
  });
});
