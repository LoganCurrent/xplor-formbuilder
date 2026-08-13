import { mount } from '@vue/test-utils';
import NewMessage from '@/components/Inbox/NewMessage.vue';
describe('NewMessage.vue', () => {
  let wrapper;
  const deleteThread = jest.fn();

  beforeEach(() => {
    wrapper = mount(NewMessage, {
      propsData: {
        deleteThread,
        active: true,
        thread: {
          contact_id: '1234',
          email: '',
          first_name: 'John',
          last_name: 'Doe',
          created_at: '2025-01-01T14:48:00.000Z',
          body: '',
          unread: false,
          uuid: 'new-message',
        },
      },
    });
  });

  afterEach(() => jest.clearAllMocks());

  it('Should render New Message component', async () => {
    const newMessage = wrapper.find(
      '[data-testid="new-message-catalogue-item"]'
    );
    expect(newMessage.exists()).toBe(true);
    expect(newMessage.text()).toBe('New message to: John');
  });

  it('Should render Close button', async () => {
    const cancelNewMessage = wrapper.find('[data-testid="cancel-new-message"]');
    expect(cancelNewMessage.exists()).toBe(true);

    cancelNewMessage.trigger('click');
    expect(deleteThread).toHaveBeenCalled();
  });
});
