import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import TargetedSMSSingle from '@/components/TargetedSMS/TargetedSMSSingle.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('TargetedSMS/TargetedSMSSingle.vue', () => {
  let wrapper;
  const mockUuid = 'test-sms-uuid';

  const mockTargetedSMS = {
    id: 1,
    uuid: mockUuid,
    name: 'Test Targeted SMS',
    body: 'Test message body',
    sent: false,
    count: 100,
    settings: {
      start_date: '2025-06-01',
      start_time: '09:00',
      end_date: '2025-06-30',
      end_time: '17:00',
    },
    optouts: [],
  };

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('fetches and displays targeted SMS details on load', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    expect(wrapper.vm.targeted_sms).toEqual(mockTargetedSMS);
    expect(wrapper.vm.start_date).toBe('2025-06-01');
    expect(wrapper.vm.start_time).toBe('09:00');
    expect(wrapper.vm.end_date).toBe('2025-06-30');
    expect(wrapper.vm.end_time).toBe('17:00');
  });

  it('saves body changes successfully', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPut({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: {
        message: 'Body updated successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    wrapper.vm.targeted_sms.body = 'Updated message body';
    await wrapper.vm.saveBody();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Body updated successfully' },
    });
  });

  it('saves time settings successfully', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPut({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: {
        message: 'Times updated successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    wrapper.vm.start_date = '2025-07-01';
    wrapper.vm.start_time = '10:00';
    wrapper.vm.end_date = '2025-07-31';
    wrapper.vm.end_time = '18:00';

    await wrapper.vm.saveTimes();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Times updated successfully' },
    });
  });

  it('edits name successfully', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPut({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: {
        message: 'Name updated successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    wrapper.vm.targeted_sms.name = 'Updated SMS Name';
    await wrapper.vm.editName();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Name updated successfully' },
    });
  });

  it('deletes targeted SMS successfully', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosDelete({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: {
        message: 'SMS deleted successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();
    const mockRouter = {
      push: jest.fn(),
    };

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
          $router: mockRouter,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.deleteTargeted();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'SMS deleted successfully' },
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/apps/targeted-sms');
  });

  it('sends SMS successfully', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPost({
      'apps/targeted-sms/push': {
        message: 'SMS sent successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.sendTargetedSMS();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'SMS sent successfully' },
    });
  });

  it('handles fetch error', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: () => {
        throw new Error('Failed to fetch SMS');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('handles save body error', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPut({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: () => {
        throw new Error('Failed to save body');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.saveBody();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('handles delete error', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosDelete({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: () => {
        throw new Error('Failed to delete SMS');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.deleteTargeted();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('handles send SMS error', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPost({
      'apps/targeted-sms/push': () => {
        throw new Error('Failed to send SMS');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.sendTargetedSMS();
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('shows warning when SMS has already been sent', async () => {
    const sentSMS = { ...mockTargetedSMS, sent: true };

    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: sentSMS,
      },
    });

    const mocksOpts = createDefaultMocks();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    expect(wrapper.vm.targeted_sms.sent).toBe(true);
  });

  it('copies pre-written text correctly', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockCopyText = jest.fn().mockResolvedValue(true);
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $copyText: mockCopyText,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.copyText('incident');
    await flushPromises();

    expect(mockCopyText).toHaveBeenCalledWith('Aqua-Tots Incident');
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'Copied!',
    });

    await wrapper.vm.copyText('snow');
    await flushPromises();

    expect(mockCopyText).toHaveBeenCalledWith('Snow Day closed!');
  });

  it('handles command to delete', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosDelete({
      [`apps/targeted-sms/${mockTargetedSMS.id}`]: {
        message: 'SMS deleted successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockConfirm = jest.fn().mockResolvedValue(true);
    const mockMessage = jest.fn();
    const mockRouter = {
      push: jest.fn(),
    };

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $confirm: mockConfirm,
          $message: mockMessage,
          $router: mockRouter,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.handleCommand('delete');
    await flushPromises();

    expect(mockConfirm).toHaveBeenCalledWith(
      'Are you sure you want to delete this?'
    );
    expect(mockRouter.push).toHaveBeenCalledWith('/apps/targeted-sms');
  });

  it('confirms before sending SMS', async () => {
    setupIntegrationsAuthAxiosGet({
      [`apps/targeted-sms/${mockUuid}`]: {
        targeted_sms: mockTargetedSMS,
      },
    });

    setupIntegrationsAuthAxiosPost({
      'apps/targeted-sms/push': {
        message: 'SMS sent successfully',
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockConfirm = jest.fn().mockResolvedValue(true);
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMSSingle, {
      ...mocksOpts,
      props: {
        uuid: mockUuid,
      },
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $confirm: mockConfirm,
          $message: mockMessage,
        },
      },
      stubs: [
        'ApolloButton',
        'ApolloIcon',
        'ApolloPopover',
        'ApolloDropdownOption',
        'ApolloInput',
        'ApolloInputDate',
        'ApolloInputTime',
        'CustomAlert',
        'BbCard',
        'BBForm',
        'BBFormItem',
        'BrandbotTable',
        'BrandbotTableColumn',
      ],
    });

    await flushPromises();

    await wrapper.vm.sendSMS();
    await flushPromises();

    expect(mockConfirm).toHaveBeenCalledWith(
      'Are you sure you want to send this SMS?'
    );
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'SMS sent successfully' },
    });
  });
});
