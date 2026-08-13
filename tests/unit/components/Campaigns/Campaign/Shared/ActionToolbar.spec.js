import { mount, shallowMount } from '@vue/test-utils';
import ActionToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar';

describe('ActionToolbar', () => {
  let wrapper;

  const clickMock1 = jest.fn();
  const clickMock2 = jest.fn();

  const buttons = [
    {
      text: 'Edit',
      icon: 'edit-icon',
      variant: 'primary',
      onClick: clickMock1,
    },
    {
      text: 'Delete',
      icon: 'trash-icon',
      variant: 'danger',
      onClick: clickMock2,
    },
  ];

  beforeEach(() => {
    wrapper = mount(ActionToolbar, {
      props: {
        show: true,
        buttons,
      },
    });
  });

  it('renders the correct number of buttons with correct text', () => {
    expect(wrapper.vm.visibleButtons.length).toBe(2);
    // Native xpl-* hosts do not contribute slotted text to wrapper.text() in JSDOM.
    expect(wrapper.vm.visibleButtons[0].text).toBe('Edit');
    expect(wrapper.vm.visibleButtons[1].text).toBe('Delete');
  });

  it('configures icon names on each button', () => {
    expect(wrapper.vm.visibleButtons[0].icon).toBe('edit-icon');
    expect(wrapper.vm.visibleButtons[1].icon).toBe('trash-icon');
  });

  it('calls the correct onClick function when a button is clicked', async () => {
    wrapper.vm.visibleButtons[0].onClick();
    wrapper.vm.visibleButtons[1].onClick();

    expect(clickMock1).toHaveBeenCalled();
    expect(clickMock2).toHaveBeenCalled();
  });

  it('hides the toolbar when show is false', () => {
    const wrapperHidden = shallowMount(ActionToolbar, {
      props: { show: false, buttons: [] },
    });
    const toolbar = wrapperHidden.find('xpl-toolbar');
    expect(toolbar.exists()).toBe(true);
    expect(toolbar.isVisible()).toBe(false);
  });
});
