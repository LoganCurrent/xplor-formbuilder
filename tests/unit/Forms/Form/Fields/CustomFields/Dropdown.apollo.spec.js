import { render, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import Dropdown from '@/components/Forms/Form/Fields/CustomFields/Dropdown';

describe('Dropdown.vue', () => {
  it('renders the toggle switch', async () => {
    render(Dropdown, {
      props: {},
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Required')).toBeInTheDocument();
  });
});
