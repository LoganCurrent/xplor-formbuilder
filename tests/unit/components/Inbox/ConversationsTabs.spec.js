import { mount } from '@vue/test-utils';
import ThreadItem from '@/components/Inbox/ThreadItem.vue';
import Conversation from '@/components/Inbox/Conversations.vue';
import moment from 'moment';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('Conversation.vue', () => {
  let wrapper;
  const mockThreads = {
    1: {
      contact_id: 1,
      name: 'Thread 1',
      unread: true,
      created_at: '2025-01-13 10:00:00',
    },
    2: {
      contact_id: 2,
      name: 'Thread 2',
      unread: false,
      created_at: '2025-01-14 10:00:00',
    },
    3: {
      contact_id: 3,
      name: 'Thread 3',
      unread: true,
      created_at: '2025-01-15 10:00:00',
    },
  };
  // Insertion order is older-first; Unread tab should render newest-first.
  const mockUnreadThreads = {
    1: mockThreads[1],
    3: mockThreads[3],
  };

  beforeEach(() => {
    const mocksOpts = createDefaultMocks(
      {},
      {
        $filters: {
          humanDateTime: (date) => moment(date).format('MMM Do Y [at] h:mma'),
          humanDateMin: (date) => moment(date).fromNow(),
        },
      }
    );
    wrapper = mount(Conversation, {
      data() {
        return {
          threads: mockThreads,
          unreadThreads: mockUnreadThreads,
          unreadKeys: Object.keys(mockUnreadThreads),
          activeTab: 'all',
          selectedThread: null,
        };
      },
      ...mocksOpts,
    });
  });

  it('renders all threads when the "All" tab is active', async () => {
    wrapper.vm.activeTab = 'all';
    await nextTick();
    const threadItems = wrapper.findAllComponents(ThreadItem);
    expect(threadItems).toHaveLength(Object.keys(mockThreads).length);
  });

  it('renders only unread threads when the "Unread" tab is active', async () => {
    wrapper.vm.activeTab = 'unread';
    await nextTick();
    await nextTick();
    const threadItems = wrapper.findAllComponents(ThreadItem);
    expect(threadItems).toHaveLength(Object.keys(mockUnreadThreads).length);
  });

  it('renders Unread tab threads sorted by created_at descending', async () => {
    wrapper.vm.activeTab = 'unread';
    await nextTick();

    const threadItems = wrapper.findAllComponents(ThreadItem);
    expect(threadItems).toHaveLength(2);
    expect(threadItems.at(0).props('thread')).toEqual(mockThreads[3]); // newer
    expect(threadItems.at(1).props('thread')).toEqual(mockThreads[1]); // older

    // Updating an unread conversation's timestamp should move it to the top.
    wrapper.vm.unreadThreads = {
      ...wrapper.vm.unreadThreads,
      1: { ...mockThreads[1], created_at: '2025-01-16 10:00:00' },
    };
    await nextTick();

    const resortedItems = wrapper.findAllComponents(ThreadItem);
    expect(resortedItems.at(0).props('thread').contact_id).toBe(1);
    expect(resortedItems.at(1).props('thread').contact_id).toBe(3);
  });

  it('updates the active tab on button click', async () => {
    const buttons = wrapper.findAll('button');
    const allTabButton = findWrapperMatching(buttons, (button) =>
      button.text().includes('All Messages')
    );
    const unreadTabButton = findWrapperMatching(buttons, (button) =>
      button.text().includes('Unread')
    );
    expect(allTabButton).toBeTruthy();
    expect(unreadTabButton).toBeTruthy();
    await unreadTabButton.trigger('click');
    expect(wrapper.vm.activeTab).toBe('unread');
    await allTabButton.trigger('click');
    expect(wrapper.vm.activeTab).toBe('all');
  });
});
