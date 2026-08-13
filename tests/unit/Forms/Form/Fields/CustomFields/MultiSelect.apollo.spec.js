import { render, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import MultiSelect from '@/components/Forms/Form/Fields/CustomFields/Multiselect';

describe('MultiSelect.vue', () => {
  it('renders the toggle switch', async () => {
    render(MultiSelect, {
      props: {},
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Required')).toBeInTheDocument();
  });
});
