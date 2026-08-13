import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import MatchedContactsModal from '@/components/Inbox/MatchedContactsModal.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('MatchedContactsModal.vue', () => {
  let wrapper;

  const mockContacts = [
    {
      uuid: 'contact-uuid-1',
      contact_id: 123,
      email: 'haris@example.com',
      first_name: 'Haris',
      last_name: 'Upload',
      brandbot_phone: '+17257258985',
      match_phone: '+17257258985',
      match_type: 'exact_brandbot_phone',
      unsubscribed_sms_at: null,
    },
    {
      uuid: 'contact-uuid-2',
      contact_id: 456,
      email: 'second@example.com',
      first_name: null,
      last_name: null,
      brandbot_phone: '+17257258985',
      match_phone: '+17257258985',
      match_type: 'normalized_brandbot_phone',
      unsubscribed_sms_at: '2024-01-01T00:00:00Z',
    },
    {
      uuid: 'contact-uuid-3',
      contact_id: 789,
      email: null,
      first_name: null,
      last_name: null,
      from: '+17257258985',
      match_phone: '+17257258985',
      match_type: 'exact_brandbot_phone',
      unsubscribed_sms_at: null,
    },
  ];

  const createWrapper = (props = {}) => {
    return mount(MatchedContactsModal, {
      props: {
        isOpen: true,
        contacts: mockContacts,
        matchedCount: 3,
        ...props,
      },
      global: {
        components: {
          ApolloModal,
          ApolloButton,
          ApolloIcon,
        },
      },
      ...createDefaultMocks(),
    });
  };

  beforeEach(() => {
    document.body.classList.remove('stop-scroll');
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    document.body.classList.remove('stop-scroll');
  });

  describe('rendering', () => {
    it('renders ApolloModal with isOpen prop', () => {
      wrapper = createWrapper({ isOpen: true });

      const modal = wrapper.findComponent(ApolloModal);
      expect(modal.exists()).toBe(true);
      expect(modal.props('isOpen')).toBe(true);
      expect(modal.props('size')).toBe('medium');
    });

    it('renders plural title when matchedCount is not 1', () => {
      wrapper = createWrapper({ matchedCount: 3 });

      expect(wrapper.text()).toContain('3 matched contacts');
    });

    it('renders singular title when matchedCount is 1', () => {
      wrapper = createWrapper({
        matchedCount: 1,
        contacts: [mockContacts[0]],
      });

      expect(wrapper.text()).toContain('1 matched contact');
      expect(wrapper.text()).not.toContain('1 matched contacts');
    });

    it('renders description and contact list', () => {
      wrapper = createWrapper();

      expect(wrapper.text()).toContain(
        'These contacts share the same phone number as this conversation.'
      );
      expect(
        wrapper.find('[data-testid="matched-contacts-modal-list"]').exists()
      ).toBe(true);
      expect(wrapper.findAll('.matched-contact')).toHaveLength(3);
    });

    it('renders contact names, email, phone, and formatted match type', () => {
      wrapper = createWrapper();

      expect(wrapper.text()).toContain('Haris Upload');
      expect(wrapper.text()).toContain('haris@example.com');
      expect(wrapper.text()).toContain('+17257258985');
      expect(wrapper.text()).toContain('Exact brandbot phone');
      expect(wrapper.text()).toContain('Normalized brandbot phone');
    });

    it('falls back to email when contact name is missing', () => {
      wrapper = createWrapper({
        contacts: [mockContacts[1]],
        matchedCount: 1,
      });

      expect(wrapper.text()).toContain('second@example.com');
    });

    it('falls back to phone when contact name and email are missing', () => {
      wrapper = createWrapper({
        contacts: [mockContacts[2]],
        matchedCount: 1,
      });

      expect(wrapper.text()).toContain('+17257258985');
    });

    it('renders contact profile link when uuid is present', () => {
      wrapper = createWrapper({
        contacts: [mockContacts[0]],
        matchedCount: 1,
      });

      const link = wrapper.find('.contact-link');
      expect(link.exists()).toBe(true);
      expect(link.attributes('href')).toBe('/contacts/contact-uuid-1');
      expect(link.attributes('target')).toBe('_blank');
    });

    it('does not render contact profile link when uuid is missing', () => {
      wrapper = createWrapper({
        contacts: [
          {
            ...mockContacts[2],
            uuid: null,
          },
        ],
        matchedCount: 1,
      });

      expect(wrapper.find('.contact-link').exists()).toBe(false);
    });

    it('renders SMS unsubscribed label when contact is unsubscribed', () => {
      wrapper = createWrapper({
        contacts: [mockContacts[1]],
        matchedCount: 1,
      });

      expect(wrapper.text()).toContain('SMS unsubscribed');
    });
  });

  describe('body scroll lock', () => {
    it('adds stop-scroll to body when modal is open', () => {
      wrapper = createWrapper({ isOpen: true });

      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });

    it('removes stop-scroll from body when modal closes', async () => {
      wrapper = createWrapper({ isOpen: true });
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      await wrapper.setProps({ isOpen: false });
      await nextTick();

      expect(document.body.classList.contains('stop-scroll')).toBe(false);
    });

    it('removes stop-scroll from body when component unmounts', () => {
      wrapper = createWrapper({ isOpen: true });
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      wrapper.unmount();

      expect(document.body.classList.contains('stop-scroll')).toBe(false);
    });

    it('does not remove stop-scroll when mounting closed while another UI locked scroll', () => {
      document.body.classList.add('stop-scroll');

      wrapper = createWrapper({ isOpen: false });

      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });

    it('does not remove stop-scroll when closing if another UI locked scroll first', async () => {
      document.body.classList.add('stop-scroll');

      wrapper = createWrapper({ isOpen: true });
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      await wrapper.setProps({ isOpen: false });
      await nextTick();

      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });

    it('does not remove stop-scroll on unmount if another UI locked scroll first', () => {
      document.body.classList.add('stop-scroll');

      wrapper = createWrapper({ isOpen: true });
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      wrapper.unmount();

      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });
  });

  describe('close behavior', () => {
    it('emits close when Close button is clicked', async () => {
      wrapper = createWrapper();

      const closeButton = wrapper.findComponent(ApolloButton);
      await closeButton.trigger('click');

      expect(wrapper.emitted('close')).toHaveLength(1);
    });

    it('emits close when ApolloModal emits modalClosed', async () => {
      wrapper = createWrapper();

      await wrapper.findComponent(ApolloModal).vm.$emit('modalClosed');

      expect(wrapper.emitted('close')).toHaveLength(1);
    });
  });

  describe('list scroll behavior', () => {
    it('resets list scroll position when modal opens', async () => {
      wrapper = createWrapper({ isOpen: false });
      const list = wrapper.find('[data-testid="matched-contacts-modal-list"]')
        .element;
      list.scrollTop = 120;

      await wrapper.setProps({ isOpen: true });
      await nextTick();

      expect(list.scrollTop).toBe(0);
    });

    it('applies scrollable list styles', () => {
      wrapper = createWrapper();

      const list = wrapper.find('[data-testid="matched-contacts-modal-list"]');
      expect(list.classes()).toContain('matched-contacts-list');
    });
  });
});
