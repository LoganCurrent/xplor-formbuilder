import { render, fireEvent, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import FormAdvanced from '@/components/Forms/Form/FormAdvanced.vue';

describe('FormAdvanced.vue', () => {
  const advancedFormFieldProps = {
    form: {
      settings: {},
      fields: [],
    },
  };

  it('renders properly with user inputs', async () => {
    render(FormAdvanced, {
      ...createDefaultMocks({
        getters: {
          currentUserActiveVendor: 'mindbody',
        },
      }),
      props: advancedFormFieldProps,
    });

    const option = await screen.findByText('Yes, update or create them');
    expect(option).toBeInTheDocument();
    fireEvent.click(option);

    const phoneInput = await screen.findByText('Phone Number');
    expect(phoneInput).toBeInTheDocument();
    fireEvent.click(phoneInput);

    const emergencyInput = await screen.findByText('Emergency Contact');
    expect(emergencyInput).toBeInTheDocument();
    fireEvent.click(emergencyInput);
  });
});
