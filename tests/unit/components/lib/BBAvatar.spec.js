import BBAvatar from '@/components/BBAvatar.vue';
import { mount } from '@vue/test-utils';

describe('BBAvatar.vue', () => {
  it('Correctly renders username initials', async () => {
    const wrapper = mount(BBAvatar, {
      propsData: {
        username: 'John Doe',
      },
    });

    // Component should render successfully
    expect(wrapper.exists()).toBeTruthy();

    // Component should show the user initials from username prop
    const textComponent = wrapper.find('span');
    expect(textComponent.text()).toEqual('JD');
  });

  it('Renders without errors when null username is provided', async () => {
    const wrapper = mount(BBAvatar, {
      propsData: {
        username: null,
      },
    });

    expect(wrapper.exists()).toBeTruthy();

    // Component should show an empty string when a null value for username prop is provided
    const textComponent = wrapper.find('span');
    expect(textComponent.text()).toEqual('');
  });

  it('Renders without errors when no value is provided for username', async () => {
    const wrapper = mount(BBAvatar);

    expect(wrapper.exists()).toBeTruthy();

    // Component should show an empty string when an empty string value when no username prop is provided
    const textComponent = wrapper.find('span');
    expect(textComponent.text()).toEqual('');
  });
});
