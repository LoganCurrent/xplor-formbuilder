import { render, fireEvent, screen } from '@testing-library/vue';
import FormMarketing from '@/components/Forms/Form/FormMarketing.vue';

describe('FormMarketing.vue', () => {
  it('renders properly with user inputs', async () => {
    render(FormMarketing, {
      props: {
        form: {
          settings: {},
          fields: [],
        },
      },
    });

    const pageViewEvent = await screen.findByText('PageView Event');
    expect(pageViewEvent).toBeInTheDocument();
    fireEvent.click(pageViewEvent);

    const leadEvent = await screen.findByText('Lead Event');
    expect(leadEvent).toBeInTheDocument();
    fireEvent.click(leadEvent);
  });
});
