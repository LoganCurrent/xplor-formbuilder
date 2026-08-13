import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import MergeTags from '@/components/Settings/MergeTags.vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import MergeTagsForm from '@/components/Settings/MergeTagsForm.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

/** ApolloInput binds to xpl-input; fireEvent.update on inner inputs does not update Vue state. */
async function setApolloInputByPlaceholder(container, placeholder, value) {
  await waitFor(() => {
    const inner =
      container.querySelector(
        `xpl-input input[placeholder="${placeholder}"]`
      ) || container.querySelector(`input[placeholder="${placeholder}"]`);
    expect(inner).toBeTruthy();
  });
  const inner =
    container.querySelector(`xpl-input input[placeholder="${placeholder}"]`) ||
    container.querySelector(`input[placeholder="${placeholder}"]`);
  const xpl = inner.closest('xpl-input');
  expect(xpl).toBeTruthy();
  xpl.dispatchEvent(new CustomEvent('valueChange', { detail: value }));
}

jest.mock('@/api/AuthAxios');

describe('MergeTagsForm.vue', () => {
  let wrapper;

  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    wrapper = render(MergeTags, {
      propsData: {
        currentAccount: {
          merge_tags: [
            {
              id: 1,
              identifier: 'tag1',
              label: 'Tag 1',
              value: 'Value 1',
              franchise: false,
            },
            {
              id: 2,
              identifier: 'tag2',
              label: 'Tag 2',
              value: 'Value 2',
              franchise: true,
            },
          ],
          franchise: true,
          family: false,
        },
      },
      ...createDefaultMocks({
        featureFlags: {
          ...featureFlagsOverrides,
        },
      }),
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    setupIntegrationsAuthAxiosPost({
      'accounts/merge-tags': {},
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('should render the xpl-modal', async () => {
      renderComponent();

      const [modalTitle, button] = await screen.findAllByText('Add Merge Tag');

      fireEvent.click(button);
      await flushPromises();

      expect(modalTitle).toBeInTheDocument();

      await waitFor(() => {
        const header = modalTitle.closest('.xpl-modal__header');
        expect(header).toHaveClass('xpl-modal__header');
      });

      const textRadioOption = screen.getByText('Text');
      fireEvent.click(textRadioOption);

      await setApolloInputByPlaceholder(
        wrapper.container,
        'Label',
        'Example Label'
      );
      await setApolloInputByPlaceholder(
        wrapper.container,
        'Value',
        'Example Value'
      );
      await setApolloInputByPlaceholder(
        wrapper.container,
        'Identifier',
        'example_label'
      );
      await flushPromises();

      const saveButton = wrapper.container.querySelector(
        '#merge_tag_create_button'
      );
      expect(saveButton).toBeTruthy();
      await fireEvent.click(saveButton);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/merge-tags', {
        franchise: false,
        identifier: 'example_label',
        label: 'Example Label',
        value: 'Example Value',
      });
    });
  });

  describe('MergeTagsForm Apollo behavior', () => {
    let apolloWrapper;

    const mountApolloForm = () => {
      apolloWrapper = mount(MergeTagsForm, {
        ...createDefaultMocks(),
      });
      apolloWrapper.setData({ new_merge_tag: true });
      return apolloWrapper;
    };

    it('keeps selected choice unchanged while typing in inputs', async () => {
      mountApolloForm();
      apolloWrapper.vm.handleMergeTagTypeChange('url');
      await nextTick();

      apolloWrapper.setData({ label: 'My Label' });
      apolloWrapper.setData({ value: 'My Value' });
      apolloWrapper.setData({ identifier: 'my_label' });
      await nextTick();

      expect(apolloWrapper.vm.mergeType).toBe('url');
    });

    it('selects Text by default when opening with Apollo flag on', async () => {
      mountApolloForm();
      await nextTick();
      expect(apolloWrapper.vm.mergeType).toBe('text');
    });

    it('resets fields and choice to Text after close and reopen', async () => {
      mountApolloForm();
      apolloWrapper.setData({
        label: 'X',
        value: 'Y',
        identifier: 'x',
        mergeType: 'url',
      });
      await nextTick();

      apolloWrapper.vm.handleCancel();
      await nextTick();

      apolloWrapper.vm.openModal();
      await nextTick();

      expect(apolloWrapper.vm.label).toBe(null);
      expect(apolloWrapper.vm.value).toBe(null);
      expect(apolloWrapper.vm.identifier).toBe(null);
      expect(apolloWrapper.vm.mergeType).toBe('text');
    });

    it('should render xpl-tabs for the available types', async () => {
      renderComponent();

      await flushPromises();

      // xpl-tabs renders tab labels on desktop tabs and duplicates them in the mobile xpl-select
      expect(
        screen.getByRole('tab', { name: /Account Merge Tags/i })
      ).toBeInTheDocument();

      await waitFor(() => {
        const xplTabs = document.querySelector('.xpl-tabs');
        expect(xplTabs).toBeInTheDocument();
      });
    });
  });
});
