import { render, waitFor } from '@testing-library/vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

describe('ApolloButton.vue', () => {
  it('shows spinner when loading prop is true', async () => {
    const { container } = render(ApolloButton, {
      propsData: {
        loading: true,
      },
    });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).toBeVisible();
    });
  });

  it('hides spinner when loading prop is false', async () => {
    const { container } = render(ApolloButton, {
      propsData: {
        loading: false,
      },
    });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).not.toBeVisible();
    });
  });

  it('hides spinner when loading prop is not provided', async () => {
    const { container } = render(ApolloButton);

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).not.toBeVisible();
    });
  });

  it('shows spinner when loading prop changes from false to true', async () => {
    const { container, rerender } = render(ApolloButton, {
      propsData: {
        loading: false,
      },
    });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).not.toBeVisible();
    });

    await rerender({ loading: true });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).toBeVisible();
    });
  });

  it('hides spinner when loading prop changes from true to false', async () => {
    const { container, rerender } = render(ApolloButton, {
      propsData: {
        loading: true,
      },
    });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).toBeVisible();
    });

    await rerender({ loading: false });

    await waitFor(() => {
      const spinner = container.querySelector('.spinner');
      expect(spinner).not.toBeVisible();
    });
  });

  it('forwards type="button" to xpl-button so the inner native button is not an implicit submit control', async () => {
    const { container } = render(ApolloButton, {
      propsData: {
        type: 'button',
        text: 'Action',
      },
    });

    await waitFor(() => {
      const xplButton = container.querySelector('xpl-button');
      expect(xplButton).toBeInTheDocument();
      const innerButton =
        xplButton.shadowRoot?.querySelector('button') ||
        xplButton.querySelector('button');
      expect(innerButton).toBeTruthy();
      expect(innerButton).toHaveAttribute('type', 'button');
    });
  });
});
