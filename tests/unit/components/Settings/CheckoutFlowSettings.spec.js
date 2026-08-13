import * as api from '@/api';
import CheckoutFlowSettings from '@/components/Settings/CheckoutFlowSettings.vue';
import { shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api');

function mountWithMetadata(metadataOverrides = {}) {
  const mocksOpts = createDefaultMocks({
    state: {
      user: {
        current_account: {
          id: 1234,
          currency: 'USD',
          liability_waiver: 'Liability waiver text',
          account_emails_metadata: {
            lp_button_color: '#000000',
            lp_page_color: '#ffffff',
            lp_email: 'help@test.com',
            lp_phone: '+15555551234',
            ...metadataOverrides,
          },
        },
      },
    },
  });

  return shallowMount(CheckoutFlowSettings, { ...mocksOpts });
}

describe('CheckoutFlowSettings - Landing Page Logo Width (XPL-1397)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.updateAccount.mockResolvedValue({ message: 'Account updated.' });
  });

  it('initializes Logo Width from account_emails_metadata.lp_logo_width', () => {
    const wrapper = mountWithMetadata({ lp_logo_width: '150px' });

    // The saved value lives on account_emails_metadata, so it must be read
    // from there (not from a non-existent top-level current_account field).
    expect(wrapper.vm.settings.logo_width).toBe('150');
  });

  it('persists Logo Width back as a px value on save', () => {
    const wrapper = mountWithMetadata({ lp_logo_width: '150px' });

    wrapper.vm.save();

    expect(api.updateAccount).toHaveBeenCalledWith(
      1234,
      expect.objectContaining({ lp_logo_width: '150px' })
    );
  });

  it('does not persist the literal string "nullpx" when Logo Width is empty', () => {
    const wrapper = mountWithMetadata(); // no lp_logo_width configured

    expect(wrapper.vm.settings.logo_width).toBeNull();

    wrapper.vm.save();

    expect(api.updateAccount).toHaveBeenCalledWith(
      1234,
      expect.not.objectContaining({ lp_logo_width: 'nullpx' })
    );
  });
});
