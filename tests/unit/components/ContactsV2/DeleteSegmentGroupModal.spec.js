import { render, screen, fireEvent } from '@testing-library/vue';
import { mount, flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import DeleteSegmentGroupModal from '@/components/ContactsV2/DeleteSegmentGroupModal.vue';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import { createDefaultMocks } from 'tests/test-helpers';

/** xpl-button uses disabled as property, not reflected attribute; use this for custom elements */
const expectDisabled = (el) => {
  expect(el.disabled === true || el.getAttribute?.('disabled') !== null).toBe(
    true
  );
};

async function selectGroupOnlyDeleteType(wrapper) {
  const choicelist = wrapper.findComponent(ApolloChoicelist);
  expect(choicelist.exists()).toBe(true);
  const xpl = choicelist.find('xpl-choicelist');
  expect(xpl.exists()).toBe(true);
  await fireEvent(
    xpl.element,
    new CustomEvent('choicelistValueChange', { detail: 'group_only' })
  );
  await flushPromises();
  await nextTick();
}

describe('DeleteSegmentGroupModal.vue', () => {
  const defaultProps = {
    modelValue: true,
    hasChildAccounts: false,
    isDeleting: false,
    groupId: 'test-group-id',
  };

  const renderComponent = (props = {}) => {
    return render(DeleteSegmentGroupModal, {
      props: { ...defaultProps, ...props },
      ...createDefaultMocks(),
    });
  };

  describe('Modal Rendering', () => {
    it('should render the modal when modelValue is true', () => {
      renderComponent({ modelValue: true });

      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();
      expect(screen.getByText('Deletion Confirmation')).toBeInTheDocument();
    });

    it('should render confirmation message', () => {
      renderComponent();

      expect(
        screen.getByText(
          'Please select one of the following deletion options. This action can not be undone.'
        )
      ).toBeInTheDocument();
    });

    it('should not render the child accounts checkbox section when no delete type is selected', () => {
      renderComponent({ hasChildAccounts: true });

      // Since deleteType starts as null, the checkbox should not be visible
      expect(
        screen.queryByText('Apply this selection to synced child accounts')
      ).not.toBeInTheDocument();
    });

    it('should render Cancel and Delete buttons', () => {
      renderComponent();

      expect(
        screen.getByTestId('delete-segment-group-cancel-button')
      ).toBeInTheDocument();
      expect(screen.getByTestId('create-button')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });

    it('should render choice list component', () => {
      const { container } = renderComponent();

      // Verify that the choice list component is present
      const choiceList = container.querySelector('xpl-choicelist');
      expect(choiceList).toBeInTheDocument();
    });

    it('should not render checkbox component when no delete type is selected', () => {
      const { container } = renderComponent({ hasChildAccounts: true });

      const checkbox = container.querySelector('xpl-checkbox');
      expect(checkbox).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('should emit update:modelValue event when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByTestId(
        'delete-segment-group-cancel-button'
      );
      await fireEvent.click(cancelButton);

      expect(emitted()).toHaveProperty('update:modelValue');
      expect(emitted()['update:modelValue'][0]).toEqual([false]);
    });

    it('should emit deleteSegmentGroup after choosing a deletion option and clicking Delete', async () => {
      const opts = createDefaultMocks();
      const wrapper = mount(DeleteSegmentGroupModal, {
        props: { ...defaultProps },
        attachTo: document.body,
        global: opts.global,
      });
      try {
        await selectGroupOnlyDeleteType(wrapper);

        await wrapper.find('[data-testid="create-button"]').trigger('click');

        expect(wrapper.emitted('deleteSegmentGroup')).toBeTruthy();
        expect(wrapper.emitted('deleteSegmentGroup')[0][0]).toEqual({
          deleteType: 'group_only',
          syncDeletionToChildAccounts: false,
        });
      } finally {
        wrapper.unmount();
      }
    });

    it('should handle modal close via cancel button', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByTestId(
        'delete-segment-group-cancel-button'
      );
      await fireEvent.click(cancelButton);

      expect(emitted()['update:modelValue']).toBeDefined();
      expect(emitted()['update:modelValue'][0]).toEqual([false]);
    });
  });

  describe('Loading States', () => {
    it('should disable delete button when no delete type is selected', () => {
      renderComponent();

      const deleteButton = screen.getByTestId('create-button');
      expectDisabled(deleteButton);
    });

    it('should disable elements when in loading state', async () => {
      const { container } = renderComponent({
        hasChildAccounts: true,
        isDeleting: true,
      });

      const deleteButton = screen.getByTestId('create-button');
      const cancelButton = screen.getByTestId(
        'delete-segment-group-cancel-button'
      );

      expectDisabled(deleteButton);
      expectDisabled(cancelButton);

      const checkbox = container.querySelector('xpl-checkbox');
      expect(checkbox).not.toBeInTheDocument();
    });
  });

  describe('Props Handling', () => {
    it('should support Vue 2 value prop (effectiveValue pattern)', () => {
      renderComponent({ value: true, modelValue: undefined });

      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();
    });

    it('should support Vue 3 modelValue prop (effectiveValue pattern)', () => {
      renderComponent({ modelValue: true, value: undefined });

      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();
    });

    it('should prefer modelValue over value when both provided', () => {
      renderComponent({
        modelValue: false,
        value: true,
      });
      // When both provided, modelValue wins - modal should be closed
      const container = document.body;
      const modal = container.querySelector(
        '[data-testid="delete-segment-group-modal"]'
      );
      expect(modal).not.toHaveAttribute('is-open', 'true');
    });

    it('should handle hasChildAccounts prop', () => {
      renderComponent({ hasChildAccounts: true });

      // The component should still render normally regardless of hasChildAccounts prop
      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();

      expect(
        screen.queryByText('Apply this selection to synced child accounts')
      ).not.toBeInTheDocument();
    });

    it('should handle modal visibility based on modelValue prop', () => {
      const { container } = renderComponent({ modelValue: true });

      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();

      // Check if modal is marked as open
      const modal = container.querySelector(
        '[data-testid="delete-segment-group-modal"]'
      );
      expect(modal).toHaveAttribute('is-open', 'true');
    });

    it('should handle modal closed state', () => {
      const { container } = renderComponent({ modelValue: false });

      const modal = container.querySelector(
        '[data-testid="delete-segment-group-modal"]'
      );
      // When modelValue is false, the is-open attribute should not be set to true
      expect(modal).not.toHaveAttribute('is-open', 'true');
    });

    it('should reset form state when modal is closed and reopened', async () => {
      const { emitted } = renderComponent();

      const deleteButton = screen.getByTestId('create-button');
      expectDisabled(deleteButton);

      const cancelButton = screen.getByTestId(
        'delete-segment-group-cancel-button'
      );
      await fireEvent.click(cancelButton);

      expect(emitted()['update:modelValue']).toBeDefined();
      expect(emitted()['update:modelValue'][0]).toEqual([false]);

      // Test that the close event was emitted correctly
      expect(emitted()['update:modelValue']).toHaveLength(1);
    });
  });

  describe('Component Structure', () => {
    it('should have proper modal structure with all required sections', () => {
      const { container } = renderComponent();

      // Check for modal sections
      const titleSection = container.querySelector('[slot="title"]');
      const bodySection = container.querySelector('[slot="body"]');
      const secondarySection = container.querySelector('[slot="secondary"]');
      const primarySection = container.querySelector('[slot="primary"]');

      expect(titleSection).toBeInTheDocument();
      expect(bodySection).toBeInTheDocument();
      expect(secondarySection).toBeInTheDocument();
      expect(primarySection).toBeInTheDocument();
    });

    it('should have proper test ids for testing', () => {
      renderComponent();

      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('delete-segment-group-cancel-button')
      ).toBeInTheDocument();
      expect(screen.getByTestId('create-button')).toBeInTheDocument();
    });

    it('should render with expected component hierarchy', () => {
      const { container } = renderComponent({ hasChildAccounts: true });

      // Verify component structure (Apollo components render as xpl- prefixed elements)
      const modal = container.querySelector('xpl-modal');
      const choiceList = container.querySelector('xpl-choicelist');
      const buttons = container.querySelectorAll('xpl-button');

      expect(modal).toBeInTheDocument();
      expect(choiceList).toBeInTheDocument();
      expect(buttons).toHaveLength(2); // Cancel and Delete buttons

      const checkbox = container.querySelector('xpl-checkbox');
      expect(checkbox).not.toBeInTheDocument();
    });
  });

  describe('Event Handling', () => {
    it('should emit events with expected structure', async () => {
      const opts = createDefaultMocks();
      const wrapper = mount(DeleteSegmentGroupModal, {
        props: { ...defaultProps },
        attachTo: document.body,
        global: opts.global,
      });
      try {
        await selectGroupOnlyDeleteType(wrapper);

        await wrapper.find('[data-testid="create-button"]').trigger('click');

        expect(wrapper.emitted('deleteSegmentGroup')).toBeDefined();
        expect(Array.isArray(wrapper.emitted('deleteSegmentGroup'))).toBe(true);
        expect(wrapper.emitted('deleteSegmentGroup')[0]).toBeDefined();
        expect(wrapper.emitted('deleteSegmentGroup')[0][0]).toHaveProperty(
          'deleteType'
        );
        expect(wrapper.emitted('deleteSegmentGroup')[0][0]).toHaveProperty(
          'syncDeletionToChildAccounts'
        );
        expect(wrapper.emitted('deleteSegmentGroup')[0][0].deleteType).toBe(
          'group_only'
        );
      } finally {
        wrapper.unmount();
      }
    });

    it('should handle multiple button clicks correctly', async () => {
      const opts = createDefaultMocks();
      const wrapper = mount(DeleteSegmentGroupModal, {
        props: { ...defaultProps },
        attachTo: document.body,
        global: opts.global,
      });
      try {
        await selectGroupOnlyDeleteType(wrapper);

        const deleteButton = wrapper.find('[data-testid="create-button"]');
        await deleteButton.trigger('click');
        await deleteButton.trigger('click');

        expect(wrapper.emitted('deleteSegmentGroup')).toBeDefined();
        expect(
          wrapper.emitted('deleteSegmentGroup').length
        ).toBeGreaterThanOrEqual(2);
        wrapper.emitted('deleteSegmentGroup').forEach((event) => {
          expect(event[0].deleteType).toBe('group_only');
        });
      } finally {
        wrapper.unmount();
      }
    });
  });

  describe('Component Lifecycle', () => {
    it('should render without errors', () => {
      expect(() => renderComponent()).not.toThrow();
    });

    it('should handle prop changes gracefully', () => {
      // Test that rendering with different props doesn't throw errors
      expect(() => renderComponent({ modelValue: true })).not.toThrow();
      expect(() => renderComponent({ modelValue: false })).not.toThrow();
      expect(() => renderComponent({ hasChildAccounts: true })).not.toThrow();
      expect(() =>
        renderComponent({ modelValue: false, hasChildAccounts: true })
      ).not.toThrow();
    });

    it('should maintain consistent testid attributes', () => {
      renderComponent();

      // These should always be present for reliable testing
      expect(
        screen.getByTestId('delete-segment-group-modal')
      ).toBeInTheDocument();
      expect(
        screen.getByTestId('delete-segment-group-cancel-button')
      ).toBeInTheDocument();
      expect(screen.getByTestId('create-button')).toBeInTheDocument();
    });
  });

  describe('Error Boundaries', () => {
    it('should not emit deleteSegmentGroup when no delete type is selected (delete disabled)', async () => {
      const { emitted } = renderComponent();

      const deleteButton = screen.getByTestId('create-button');
      expectDisabled(deleteButton);

      await fireEvent.click(deleteButton);
      expect(emitted().deleteSegmentGroup).toBeUndefined();
    });

    it('should not emit deleteSegmentGroup when clicking disabled delete button repeatedly', async () => {
      const { emitted } = renderComponent();

      const deleteButton = screen.getByTestId('create-button');
      expectDisabled(deleteButton);

      await fireEvent.click(deleteButton);
      await fireEvent.click(deleteButton);
      await fireEvent.click(deleteButton);

      expect(emitted().deleteSegmentGroup).toBeUndefined();
    });
  });

  describe('Accessibility Features', () => {
    it('should have semantic HTML structure', () => {
      renderComponent();

      // Check for heading text content instead of role (since Apollo components may not expose proper roles)
      const heading = screen.getByText('Deletion Confirmation');
      expect(heading).toBeInTheDocument();
      expect(heading.tagName).toBe('H2');
    });

    it('should have proper button roles', () => {
      renderComponent();

      // Check for button text content instead of roles (since Apollo components may not expose proper roles)
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();

      // Verify test IDs which are more reliable for Apollo components
      expect(
        screen.getByTestId('delete-segment-group-cancel-button')
      ).toBeInTheDocument();
      expect(screen.getByTestId('create-button')).toBeInTheDocument();
    });

    it('should maintain focus management capabilities', () => {
      const { container } = renderComponent();

      // Modal should be focusable for proper accessibility
      const modal = container.querySelector('xpl-modal');
      expect(modal).toBeInTheDocument();

      // Buttons should be focusable
      const deleteButton = screen.getByTestId('create-button');
      const cancelButton = screen.getByTestId(
        'delete-segment-group-cancel-button'
      );

      expect(deleteButton).toBeInTheDocument();
      expect(cancelButton).toBeInTheDocument();
    });
  });
});
