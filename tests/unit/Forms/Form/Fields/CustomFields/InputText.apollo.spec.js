import { render, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import InputText from '@/components/Forms/Form/Fields/CustomFields/InputText';

describe('InputText.vue', () => {
  it('renders the toggle switch', async () => {
    render(InputText, {
      props: {},
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Required')).toBeInTheDocument();
  });
});
