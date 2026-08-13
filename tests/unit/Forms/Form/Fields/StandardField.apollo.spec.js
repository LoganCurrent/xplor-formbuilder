import { render, screen } from '@testing-library/vue';
import StandardField from '@/components/Forms/Form/Fields/StandardField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('VendorField.vue', () => {
  it('renders the toggle switch', async () => {
    render(StandardField, {
      props: {
        vendorSyncSettings: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'marianatek',
        },
      },
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Include')).toBeInTheDocument();
  });
});
