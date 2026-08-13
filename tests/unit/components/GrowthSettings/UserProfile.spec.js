import { mount } from '@vue/test-utils';
import UserProfile from '@/components/GrowthSettings/UserProfile.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('GrowthSettings/UserProfile.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();

    setupIntegrationsAuthAxiosPut({
      'users/1': { message: 'User updated' },
    });

    mocksOpts = createDefaultMocks({
      state: {
        user: {
          id: 1,
          first_name: 'Test',
          last_name: 'User',
        },
      },
    });
    wrapper = mount(UserProfile, {
      ...mocksOpts,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('initializes with user details form', () => {
    const firstNameInput = wrapper.find('input[placeholder="First Name"]');
    expect(firstNameInput.exists()).toBe(true);

    const lastNameInput = wrapper.find('input[placeholder="Last Name"]');
    expect(lastNameInput.exists()).toBe(true);
  });

  it('calls updateUser and shows success message when edit name form is submitted', async () => {
    const updatedData = {
      first_name: 'Updated',
      last_name: 'User',
    };
    await wrapper.setData(updatedData);
    const userDetailsButton = wrapper.find(
      'button[id="userDetailsSubmitButton"]'
    );
    await userDetailsButton.trigger('click');
    
    await wrapper.vm.$nextTick();
    
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User updated',
    });
  });

  it('initializes with update password form', () => {
    const passwordInput = wrapper.find('input[placeholder="New Password"]');
    expect(passwordInput.exists()).toBe(true);

    const confirmPasswordInput = wrapper.find(
      'input[placeholder="Confirm New Password"]'
    );
    expect(confirmPasswordInput.exists()).toBe(true);
  });

  it('calls updateUser and shows success message when update password form is submitted', async () => {
    await wrapper.setData({
      new_password: 'password',
      confirm_new_password: 'password',
    });
    const passwordButton = wrapper.find('button[id="passwordSubmitButton"]');
    await passwordButton.trigger('click');
    
    await wrapper.vm.$nextTick();
    
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User updated',
    });
  });

  it('does not call updateUser if password and confirm password do not match', async () => {
    await wrapper.setData({
      new_password: 'password',
      confirm_new_password: 'password123',
    });
    const passwordButton = wrapper.find('button[id="passwordSubmitButton"]');
    await passwordButton.trigger('click');
    
    await wrapper.vm.$nextTick();
    
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'error',
      message: 'Please make sure your passwords match.',
    });
  });

  it('does not call updateUser if password is empty', async () => {
    await wrapper.setData({
      new_password: '',
      confirm_new_password: '',
    });
    const passwordButton = wrapper.find('button[id="passwordSubmitButton"]');
    await passwordButton.trigger('click');
    
    await wrapper.vm.$nextTick();
    
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'error',
      message: 'Please make sure all fields are filled out correctly.',
    });
  });
});
