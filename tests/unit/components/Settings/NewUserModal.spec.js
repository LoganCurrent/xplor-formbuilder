import NewUserModal from '@/components/Settings/NewUserModal.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
describe('NewUserModal.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const renderComponent = () => {
    return mount(NewUserModal, { ...mocksOpts });
  };

  it('renders modal with correct title', () => {
    const wrapper = renderComponent();

    expect(wrapper.find('.modal-header').exists()).toBe(true);
    expect(wrapper.find('.modal-header').text()).toContain(
      'Add New Team Member'
    );
  });

  it('disables invite button when super admin is selected and checkbox is unchecked', async () => {
    const wrapper = renderComponent();

    await wrapper.setData({
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      permission: 'super_admin',
      check_super_admin_agreement: false,
    });

    const inviteButton = wrapper.find('xpl-button');
    expect(inviteButton.element.disabled).toBe(true);
  });

  it('enables invite button when super admin is selected and checkbox is checked', async () => {
    const wrapper = renderComponent();

    await wrapper.setData({
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      permission: 'super_admin',
      check_super_admin_agreement: true,
    });

    const inviteButton = wrapper.find('xpl-button');
    expect(inviteButton.element.disabled).toBe(false);
  });

  it('does not show Super Admin option if user is not super', () => {
    mocksOpts.mocks.$store.state.user.is_super = false;
    const wrapper = renderComponent();

    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    const choices = apolloSelect.props('choices') || [];
    const superAdminChoice = choices.find(
      (choice) => choice.label === 'Super Admin'
    );
    expect(superAdminChoice).toBeUndefined();
  });

  it('shows Super Admin option if user is super', () => {
    mocksOpts.mocks.$store.state.user.is_super = true;
    const wrapper = renderComponent();

    const apolloSelect = wrapper.findComponent({ name: 'ApolloSelect' });
    const choices = apolloSelect.props('choices') || [];
    const superAdminChoice = choices.find(
      (choice) => choice.label === 'Super Admin'
    );
    expect(superAdminChoice).toBeDefined();
  });
});
