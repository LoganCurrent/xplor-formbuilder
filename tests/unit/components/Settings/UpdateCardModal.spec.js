import { mount } from '@vue/test-utils';
import UpdateCardModal from '@/components/Settings/UpdateCardModal.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('UpdateCardModal.vue', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div id="card-element"></div><div id="card-errors"></div>';

    const mockCreateToken = jest
      .fn()
      .mockResolvedValue({ token: { id: 'tok_123' } });
    global.Stripe = jest.fn(() => ({
      elements: jest.fn(() => ({
        create: jest.fn(() => ({
          mount: jest.fn(),
          addEventListener: jest.fn(),
        })),
      })),
      createToken: mockCreateToken,
    }));
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    delete global.Stripe;
  });

  it('updates billing card via authAxios when Save is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/billing/card': { message: 'Card updated' },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(UpdateCardModal, {
      ...mocksOpts,
    });

    await flushPromises();

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/billing/card', {
      token: 'tok_123',
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Card updated',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'update_card_modal.close',
      true
    );
  });
});
