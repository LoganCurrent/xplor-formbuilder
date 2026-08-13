import { render, waitFor, fireEvent } from '@testing-library/vue';
import ApolloNumberInput from '@/components/lib/ApolloNumberInput.vue';

describe('ApolloNumberInput.vue', () => {
  it('renders properly and updates value when input changes', async () => {
    const { container, emitted } = render(ApolloNumberInput, {
      props: {
        modelValue: 1,
        showControls: true,
        min: 1,
        max: 1000,
      },
    });

    const xplInput = container.querySelector('xpl-input');
    expect(xplInput).toBeInTheDocument();

    await waitFor(() => {
      const input = xplInput.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input.value).toBe('1');

      fireEvent.update(input, 2);
    });

    // input event should be emitted
    expect(emitted().input[0][0]).toEqual(2);
  });

  it('increases value when increase button is clicked', async () => {
    const { container, emitted } = render(ApolloNumberInput, {
      props: {
        modelValue: 1,
        showControls: true,
        min: 1,
        max: 1000,
      },
    });

    const increaseButton = container.querySelector('.volume-button.increase');
    expect(increaseButton).toBeInTheDocument();

    fireEvent.click(increaseButton);

    expect(emitted().input[0][0]).toEqual(2);
  });

  it('decreases value when decrease button is clicked', async () => {
    const { container, emitted } = render(ApolloNumberInput, {
      props: {
        modelValue: 2,
        showControls: true,
        min: 1,
        max: 1000,
      },
    });

    const decreaseButton = container.querySelector('.volume-button.decrease');
    expect(decreaseButton).toBeInTheDocument();

    fireEvent.click(decreaseButton);

    expect(emitted().input[0][0]).toEqual(1);
  });

  it('applies type button to buttons', async () => {
    const { container } = render(ApolloNumberInput, {
      props: {
        modelValue: 1,
        showControls: true,
        min: 1,
        max: 1000,
      },
    });

    const increaseButton = container.querySelector('.volume-button.increase');
    expect(increaseButton).toBeInTheDocument();
    expect(increaseButton.getAttribute('type')).toEqual('button');

    const decreaseButton = container.querySelector('.volume-button.decrease');
    expect(decreaseButton).toBeInTheDocument();
    expect(decreaseButton.getAttribute('type')).toEqual('button');
  });
});
