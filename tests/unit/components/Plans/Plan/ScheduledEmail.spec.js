import fs from 'fs';
import path from 'path';

import ScheduledEmail from '@/components/Plans/Plan/ScheduledEmail.vue';
import { TimeSlotSelector } from '@/components/EditorTools';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('flatpickr', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/event-bus', () => ({
  __esModule: true,
  default: {
    $emit: jest.fn(),
  },
}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/Plan/ScheduledEmail.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'scheduled-emails': {
        message: 'Scheduled.',
        scheduled_email: { uuid: 'new-email-uuid', id: 123 },
      },
    });
    mocksOpts = createDefaultMocks();
    jest.clearAllMocks();
    EventBus.$emit.mockClear();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const mountComponent = (propsData = {}) =>
    mount(ScheduledEmail, {
      ...mocksOpts,
      propsData: {
        scheduledPlanId: 'plan-999',
        ...propsData,
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          ApolloIcon: true,
        },
      },
    });

  it('renders the scheduled email modal title', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    expect(wrapper.text()).toContain('Add a Scheduled Email');
  });

  it('renders the date field and TimeSlotSelector', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    const dateInput = wrapper.find('#date-picker');
    expect(dateInput.exists()).toBe(true);
    expect(dateInput.classes()).toContain('form-control');

    const timeSlot = wrapper.findComponent(TimeSlotSelector);
    expect(timeSlot.exists()).toBe(true);
  });

  it('keeps date field height CSS in source (JSDOM does not apply SFC styles)', () => {
    const srcPath = path.resolve(
      __dirname,
      '../../../../../src/components/Plans/Plan/ScheduledEmail.vue'
    );
    const source = fs.readFileSync(srcPath, 'utf8');
    expect(source).toMatch(/#date-picker\s*\{[^}]*height:\s*46px/s);
  });

  it('submits addScheduledEmail with plan_id and formatted time when form is valid', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    await wrapper.setData({
      kind: 'full',
      name: 'Launch email',
      date: '2026-08-15',
      time: { hour: 3, min: '45', ampm: 'PM' },
    });
    await nextTick();

    await wrapper.find('.xpl-button--primary').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledTimes(1);
    expect(authAxios.post).toHaveBeenCalledWith(
      'scheduled-emails',
      {
        kind: 'full',
        name: 'Launch email',
        date: '2026-08-15',
        time: '3:45 PM',
        plan_id: 'plan-999',
      }
    );
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
      '/scheduled-emails/new-email-uuid'
    );
  });

  it('emits close on header close control', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    await wrapper.find('.btn-close-wrapper').trigger('click');

    expect(EventBus.$emit).toHaveBeenCalledWith('scheduled_modal.close');
  });
});
