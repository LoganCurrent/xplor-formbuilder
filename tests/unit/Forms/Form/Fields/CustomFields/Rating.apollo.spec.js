import { render, screen } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import Rating from '@/components/Forms/Form/Fields/CustomFields/Rating';

describe('MultiSelect.vue', () => {
  it('renders the toggle switch', async () => {
    render(Rating, {
      props: {},
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Required')).toBeInTheDocument();
  });
});
