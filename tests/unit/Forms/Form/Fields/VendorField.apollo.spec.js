import { render, screen } from '@testing-library/vue';
import VendorField from '@/components/Forms/Form/Fields/VendorField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('VendorField.vue', () => {
  const renderComponent = (props) => {
    return render(VendorField, {
      props,
      ...createDefaultMocks(),
    });
  };
  it('Renders with user interaction on birthday type field', async () => {
    renderComponent({
      fieldName: 'birthday',
      placeholder: 'Birthday',
    });

    expect(await screen.findByText('Birthday')).toBeInTheDocument();
    expect(await screen.findByText('Required')).toBeInTheDocument();
    expect(await screen.findByText('Include')).toBeInTheDocument();
  });

  it('Renders properly from referral type with user inputs', async () => {
    renderComponent({
      fieldName: 'referral_source',
      placeholder: 'Referral Source',
    });

    expect(await screen.findByText('Referral Source')).toBeInTheDocument();
    expect(await screen.findByText('Required')).toBeInTheDocument();
    expect(await screen.findByText('Include')).toBeInTheDocument();
  });
});
