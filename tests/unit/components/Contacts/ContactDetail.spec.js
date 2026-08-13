import * as api from '@/api';
import moment from 'moment';
import flushPromises from 'flush-promises';
import ContactDetail from '@/components/Contacts/ContactDetail.vue';
import TIMELINE_FILTERS from '@/components/Contacts/ContactDetail/timelineFilterValues.js';
import { mount, shallowMount } from '@vue/test-utils';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  getContact: jest.fn(() =>
    Promise.resolve({
      contact: {
        id: 1,
        uuid: 'test-uuid-123',
        gender: null,
        first_name: 'Fetched',
        last_name: 'Contact',
        email: 'fetched@example.com',
        created_at: '2024-01-01T00:00:00Z',
        events: [],
        tags: [],
        account_id: 1,
        contact_lists: [],
        brandbot_phone: null,
        unsubscribed_at: null,
        unsubscribed_sms_at: null,
        mobile_phone: null,
        hide_email: false,
        source: 'brandbot',
      },
    })
  ),
  getCustomTags: jest.fn(() =>
    Promise.resolve({
      tags: [],
    })
  ),
  getContactCampaigns: jest.fn(() => Promise.resolve({ campaigns: [] })),
  editContact: jest.fn(() => Promise.resolve({ message: 'Saved' })),
  deleteContact: jest.fn(() => Promise.resolve({ message: 'Success' })),
}));

const ActiveAutomationsStub = {
  name: 'ActiveAutomations',
  props: ['contactUuid'],
  template: '<div data-testid="active-automations-stub"></div>',
};

describe('ContactDetail.vue', () => {
  let wrapper;
  let mocksOpts;
  const mockUuid = 'test-uuid-123';

  const createWrapper = (
    useMountForTimeline = false,
    useReactiveTestingLibrary = false
  ) => {
    const mountFn = useMountForTimeline
      ? mount
      : useReactiveTestingLibrary
        ? render
        : shallowMount;
    const stubs = {
      ActiveAutomations: ActiveAutomationsStub,
    };
    if (useMountForTimeline) {
      stubs['xpl-icon'] = {
        template: '<span v-bind="$attrs"><slot /></span>',
        inheritAttrs: false,
      };
    }
    return mountFn(ContactDetail, {
      propsData: { uuid: mockUuid },
      attachTo: document.body,
      data() {
        return {
          contact: {
            id: 1,
            uuid: mockUuid,
            email: 'test@example.com',
            first_name: 'Test',
            last_name: 'User',
            created_at: '2024-01-01T00:00:00Z',
            tags: [],
            events: {},
            account_id: 1,
            contact_lists: [],
          },
          filteredEvents: null,
          selectedFilters: [],
          automations_tab: true,
        };
      },
      stubs,
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.clearAllMocks();
  });

  it('should return an empty object when filteredEvents is null', () => {
    wrapper = createWrapper();
    expect(wrapper.vm.timelineEvents).toEqual({});
  });

  it('should filter events based on conditions', () => {
    wrapper = createWrapper();
    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        {
          metadata: { status: 'sent' },
          note: null,
          type: 'scheduled_task',
          vendor: 'pike13',
        },
        {
          metadata: { status: 'active' },
          note: 'Important note',
          type: 'scheduled_task',
          vendor: 'marianatek',
        },
      ],
    };

    const result = wrapper.vm.timelineEvents;
    expect(Object.keys(result)).toHaveLength(1); // Only one day has events.
    expect(result['2025-01-08']).toHaveLength(2); // Both events meet the criteria.
  });

  it('should exclude events based on metadata status', () => {
    wrapper = createWrapper();
    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        {
          metadata: { status: 'waiting-behavior' },
          note: null,
          type: 'purchase',
          vendor: 'unknown',
        },
        {
          metadata: { status: 'active' },
          note: null,
          type: 'scheduled_task',
          vendor: 'pike13',
        },
      ],
    };

    const result = wrapper.vm.timelineEvents;
    expect(Object.keys(result)).toHaveLength(1);
    expect(result['2025-01-08']).toHaveLength(1);
    expect(result['2025-01-08'][0].type).toBe('scheduled_task');
  });

  it('should return all applicable events if no selectedFilters are applied', () => {
    wrapper = createWrapper();
    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        { type: 'email' },
        { type: 'purchase' },
        { type: 'scheduled_task', task_phone_call: 1 },
        { type: 'scheduled_task', task_phone_call: 0 },
      ],
      '2025-01-01': [{ type: 'visit' }],
    };
    wrapper.vm.selectedFilters = [];

    const events = wrapper.vm.timelineEvents;
    expect(Object.keys(events)).toHaveLength(1); // One date key exists.
    expect(events['2025-01-08']).toHaveLength(2); // Two events are returned.
  });

  it('updateEventItem updates an event in filteredEvents', () => {
    wrapper = createWrapper();
    const eventItem = {
      metadata: { note_id: 1 },
      note: 'Test note',
      type: 'note',
    };
    wrapper.vm.filteredEvents = {
      '2025-01-08': [eventItem],
    };

    wrapper.vm.updateEventItem(eventItem, { edit: true });

    expect(
      wrapper.vm.filteredEvents['2025-01-08'].find(
        (e) => e.metadata?.note_id === 1
      ).edit
    ).toBe(true);
  });

  it('toggleEditNote toggles edit state via updateEventItem', () => {
    wrapper = createWrapper();
    const eventItem = {
      metadata: { note_id: 1 },
      note: 'Test note',
      type: 'note',
    };
    wrapper.vm.filteredEvents = {
      '2025-01-08': [eventItem],
    };

    wrapper.vm.toggleEditNote(eventItem);

    expect(
      wrapper.vm.filteredEvents['2025-01-08'].find(
        (e) => e.metadata?.note_id === 1
      ).edit
    ).toBe(true);
  });

  it('toggleDrawer toggles drawer state via updateEventItem for non-email types', () => {
    wrapper = createWrapper();
    const eventItem = {
      metadata: { id: 1 },
      type: 'scheduled_task',
      drawer: false,
    };
    wrapper.vm.filteredEvents = {
      '2025-01-08': [eventItem],
    };

    wrapper.vm.toggleDrawer(eventItem);

    expect(
      wrapper.vm.filteredEvents['2025-01-08'].find((e) => e.metadata?.id === 1)
        .drawer
    ).toBe(true);
  });

  it('should have correct label for purchases filter and call reminder', () => {
    const purchaseFilter = TIMELINE_FILTERS.find((filter) => filter.id === 2);
    const callReminder = TIMELINE_FILTERS.find((filter) => filter.id === 6);

    expect(purchaseFilter).toBeDefined();
    expect(purchaseFilter.label).toBe('Purchase and Product Usages');
    expect(callReminder).toBeDefined();
    expect(callReminder.label).toBe('Call Reminders');
  });

  it('should show Automations tab', () => {
    wrapper = createWrapper();
    const automationsTab = wrapper
      .findAll('.tab-button')
      .filter((node) => node.text().includes('Automations'));
    expect(automationsTab.length).toBe(1);
  });
  it('should render ActiveAutomations component when automations_tab is true', () => {
    wrapper = createWrapper();
    wrapper.vm.automations_tab = true;
    expect(wrapper.findComponent(ActiveAutomationsStub).exists()).toBe(true);
    expect(
      wrapper.findComponent(ActiveAutomationsStub).props('contactUuid')
    ).toBe(mockUuid);
  });

  it('renders the correct message for MINDBODY email subscribed', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    const testItem = {
      type: 'unsubscribe',
      metadata: {
        action: 'subscribe',
        reason: 'mindbody',
      },
      vendor: 'mindbody',
    };

    wrapper.vm.filteredEvents = {
      '2025-01-08': [testItem],
    };
    await nextTick();

    await nextTick(); // Wait for DOM updates
    const itemHeaders = wrapper.findAll('.item-header');
    const matchingHeader = findWrapperMatching(itemHeaders, (w) =>
      w.text().includes('Marked as subscribed to emails in MINDBODY.')
    );
    expect(matchingHeader).toBeTruthy();
  });

  it('renders the correct message for other vendors email unsubscribed', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    const testItem = {
      type: 'unsubscribe',
      metadata: {
        action: 'unsubscribe',
        reason: 'brandbot',
      },
      vendor: 'brandbot',
    };

    wrapper.vm.filteredEvents = {
      '2025-01-08': [testItem],
    };
    await nextTick();

    await nextTick(); // Wait for DOM updates
    const itemHeaders = wrapper.findAll('.item-header');
    const matchingHeader = findWrapperMatching(itemHeaders, (w) =>
      w.text().includes('Marked as unsubscribed from emails.')
    );
    expect(matchingHeader).toBeTruthy();
  });

  it('renders the correct message for other vendors sms subscribed', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    const testItem = {
      type: 'unsubscribe',
      metadata: {
        action: 'subscribe-sms',
        reason: 'brandbot',
      },
      vendor: 'brandbot',
    };

    wrapper.vm.filteredEvents = {
      '2025-01-08': [testItem],
    };
    await nextTick();

    await nextTick(); // Wait for DOM updates
    const itemHeaders = wrapper.findAll('.item-header');
    const matchingHeader = findWrapperMatching(itemHeaders, (w) =>
      w.text().includes('Marked as subscribed to SMS.')
    );
    expect(matchingHeader).toBeTruthy();
  });

  it('renders the correct message and icon for unsubscribe-email action', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    const testItem = {
      type: 'unsubscribe',
      metadata: {
        action: 'unsubscribe-email',
      },
      vendor: 'brandbot',
    };

    wrapper.vm.filteredEvents = {
      '2025-01-08': [testItem],
    };
    await nextTick();

    await nextTick();

    const itemHeaders = wrapper.findAll('.item-header');
    const matchingHeader = findWrapperMatching(itemHeaders, (w) => {
      const text = w.text().replace(/\s+/g, ' ');
      return (
        text.includes('Marked as unsubscribed from') && text.includes('emails')
      );
    });

    expect(matchingHeader).toBeTruthy();

    // Get the DOM element and verify it's in the document
    const headerElement = matchingHeader.element;
    expect(headerElement).toBeInTheDocument();

    const img = matchingHeader.find('img');
    expect(img.exists()).toBe(true);
    const imgElement = img.element;
    expect(imgElement).toBeInTheDocument();
    expect(img.attributes('src')).toBe(
      'https://assets.brandbot.com/public/icons/timeline/unsubscribe-email.svg'
    );
  });

  it('renders "All Contacts" button', () => {
    wrapper = createWrapper();

    const button = wrapper.find('.contacts-btn');
    expect(button.exists()).toBe(true);
    expect(button.text()).toContain('All Contacts');
  });

  it('calls navigateToContacts on button click', async () => {
    const user = userEvent.setup();
    wrapper = createWrapper(false, true);

    const contactsBtn = await screen.findByRole('button', {
      name: /all contacts/i,
    });
    expect(contactsBtn).toBeInTheDocument();
    await user.click(contactsBtn);

    expect(window.location.href).toBe('/contacts');
  });

  it('renders "Subscriptions" label', () => {
    wrapper = createWrapper();

    const labels = wrapper.findAll('.label');
    const subscriptionsLabel = findWrapperMatching(labels, (el) =>
      el.text().includes('Subscriptions')
    );

    expect(subscriptionsLabel).toBeTruthy();
  });

  it('renders cancel icon for unsubscribed email and check icon for subscribed SMS', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    Object.assign(wrapper.vm.contact, {
      brandbot_phone: '123456',
      unsubscribed_at: '2024-01-01T00:00:00Z', // unsubscribed email
      unsubscribed_sms_at: null, // subscribed SMS
    });

    await nextTick();

    const cancelIcons = wrapper.findAll('.cancel-icon');
    const checkIcons = wrapper.findAll('.check-icon');

    expect(cancelIcons.length).toBe(1);
    expect(checkIcons.length).toBe(1);
  });

  it('renders cancel icon for unsubscribed email and check icon for subscribed SMS', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    Object.assign(wrapper.vm.contact, {
      brandbot_phone: '123456',
      unsubscribed_at: '2024-01-01T00:00:00Z',
      unsubscribed_sms_at: null,
    });

    await nextTick();

    expect(wrapper.findAll('.cancel-icon').length).toBe(1); // email unsubscribed
    expect(wrapper.findAll('.check-icon').length).toBe(1); // sms subscribed
  });

  it('renders cancel icons for both email and SMS if unsubscribed', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    Object.assign(wrapper.vm.contact, {
      brandbot_phone: '123456',
      unsubscribed_at: '2024-01-01T00:00:00Z',
      unsubscribed_sms_at: '2024-01-01T00:00:00Z',
    });
    await nextTick();

    expect(wrapper.findAll('.cancel-icon').length).toBe(2);
    expect(wrapper.findAll('.check-icon').length).toBe(0);
  });

  describe('SMS subscription status', () => {
    it('renders SMS sub-status even without a validated phone', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      Object.assign(wrapper.vm.contact, {
        brandbot_phone: null,
        unsubscribed_at: null,
        unsubscribed_sms_at: null,
      });
      await nextTick();

      const subStatuses = wrapper.findAll('.sub-status');
      const smsStatus = findWrapperMatching(subStatuses, (el) =>
        el.text().includes('SMS')
      );
      expect(smsStatus).toBeTruthy();
      expect(smsStatus.find('.check-icon').exists()).toBe(true);
    });

    it('shows "Unsubscribe from SMS" option without a validated phone', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      Object.assign(wrapper.vm.contact, {
        brandbot_phone: null,
        unsubscribed_at: null,
        unsubscribed_sms_at: null,
      });
      await nextTick();

      const dropdownItems = wrapper.findAll('.dropdown-item');
      const unsubSmsLink = findWrapperMatching(dropdownItems, (el) =>
        el.text().includes('Unsubscribe from SMS')
      );
      expect(unsubSmsLink).toBeTruthy();
    });

    it('showSubscribeSMS returns true when unsubscribed from SMS, even without a validated phone', () => {
      wrapper = createWrapper();

      Object.assign(wrapper.vm.contact, {
        brandbot_phone: null,
        unsubscribed_sms_at: '2024-01-01T00:00:00Z',
      });

      expect(wrapper.vm.showSubscribeSMS).toBe(true);
    });

    it('showSubscribeSMS returns false when not unsubscribed from SMS', () => {
      wrapper = createWrapper();

      Object.assign(wrapper.vm.contact, {
        brandbot_phone: null,
        unsubscribed_sms_at: null,
      });

      expect(wrapper.vm.showSubscribeSMS).toBe(false);
    });
  });

  describe('phone number display', () => {
    const findPhoneData = (w) => {
      const labels = w.findAll('.label');
      const phoneLabel = findWrapperMatching(labels, (el) =>
        el.text().includes('Phone Number')
      );
      return phoneLabel.element.parentElement;
    };

    const mountDetail = async () => {
      wrapper = createWrapper(true);
      await flushPromises();
      wrapper.vm.expand_details = true;
      await nextTick();
    };

    const findPhoneBadge = (w) => {
      const labels = w.findAll('.label');
      const phoneLabel = findWrapperMatching(labels, (el) =>
        el.text().includes('Phone Number')
      );
      return phoneLabel.element.parentElement.querySelector('xpl-badge');
    };

    it('shows a success "Valid" badge when brandbot_phone exists', async () => {
      await mountDetail();

      Object.assign(wrapper.vm.contact, {
        mobile_phone: '5551234567',
        brandbot_phone: '15551234567',
      });
      await nextTick();

      const phoneSection = findPhoneData(wrapper);
      expect(phoneSection.textContent).toContain('15551234567');
      expect(phoneSection.textContent).toContain('Valid');
      expect(phoneSection.textContent).not.toContain('Invalid');
      expect(wrapper.vm.enhancedPhoneStatus).toEqual({
        text: 'Valid',
        variant: 'success',
      });
      expect(findPhoneBadge(wrapper)).not.toBeNull();
    });

    it('shows an error "Invalid" badge when no brandbot_phone and phone_not_valid is true', async () => {
      await mountDetail();

      Object.assign(wrapper.vm.contact, {
        mobile_phone: '5551234567',
        brandbot_phone: null,
        phone_not_valid: true,
      });
      await nextTick();

      const phoneSection = findPhoneData(wrapper);
      expect(phoneSection.textContent).toContain('5551234567');
      expect(phoneSection.textContent).toContain('Invalid');
      expect(wrapper.vm.enhancedPhoneStatus).toEqual({
        text: 'Invalid',
        variant: 'error',
      });
      expect(findPhoneBadge(wrapper)).not.toBeNull();
    });

    it('shows a warning "Unverified" badge when no brandbot_phone and phone_not_valid is false', async () => {
      await mountDetail();

      Object.assign(wrapper.vm.contact, {
        mobile_phone: '5551234567',
        brandbot_phone: null,
        phone_not_valid: false,
      });
      await nextTick();

      const phoneSection = findPhoneData(wrapper);
      expect(phoneSection.textContent).toContain('Unverified');
      expect(phoneSection.textContent).not.toContain('Invalid');
      expect(wrapper.vm.enhancedPhoneStatus).toEqual({
        text: 'Unverified',
        variant: 'warning',
      });
      expect(findPhoneBadge(wrapper)).not.toBeNull();
    });

    it('shows a warning "Unverified" badge when no brandbot_phone and phone_not_valid is absent', async () => {
      await mountDetail();

      Object.assign(wrapper.vm.contact, {
        mobile_phone: '5551234567',
        brandbot_phone: null,
      });
      await nextTick();

      const phoneSection = findPhoneData(wrapper);
      expect(phoneSection.textContent).toContain('Unverified');
      expect(phoneSection.textContent).not.toContain('Invalid');
      expect(wrapper.vm.enhancedPhoneStatus).toEqual({
        text: 'Unverified',
        variant: 'warning',
      });
      expect(findPhoneBadge(wrapper)).not.toBeNull();
    });

    it('shows an inactive "No phone provided" badge when there is no mobile_phone', async () => {
      await mountDetail();

      Object.assign(wrapper.vm.contact, {
        mobile_phone: null,
        brandbot_phone: null,
      });
      await nextTick();

      const phoneSection = findPhoneData(wrapper);
      expect(phoneSection.textContent).toContain('No phone provided');
      expect(phoneSection.textContent).not.toContain('No valid phone number');
      expect(findPhoneBadge(wrapper)).not.toBeNull();
    });
  });

  it('renders "Show contact details" button when expand_details is false and DND flag is true', async () => {
    wrapper = createWrapper();

    wrapper.vm.expand_details = false;

    await nextTick();

    const buttons = wrapper.findAll('xpl-button');
    const showButton = findWrapperMatching(buttons, (btn) =>
      btn.text().includes('Show contact details')
    );

    expect(showButton).toBeTruthy();
  });

  it('renders "Hide contact details" button when expand_details is true and DND flag is true', async () => {
    wrapper = createWrapper();

    wrapper.vm.expand_details = true;

    await nextTick();

    const buttons = wrapper.findAll('xpl-button');
    const hideButton = findWrapperMatching(buttons, (btn) =>
      btn.text().includes('Hide contact details')
    );

    expect(hideButton).toBeTruthy();
  });

  it('should exclude hidden DND events', () => {
    wrapper = createWrapper();
    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        {
          metadata: { status: 'not-sent-dnd' },
          note: null,
          type: 'campaign',
        },
        {
          metadata: { status: 'active' },
          note: 'Important note',
          type: 'scheduled_task',
          vendor: 'marianatek',
        },
      ],
    };

    const result = wrapper.vm.timelineEvents;
    expect(Object.keys(result)).toHaveLength(1);
    expect(result['2025-01-08']).toHaveLength(1);
    expect(result['2025-01-08'][0].type).toBe('scheduled_task');
  });

  it('should render DND timeline message', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        {
          type: 'campaign',
          name: 'dnd-event',
          vendor: 'brandbot',
          campaign_name: 'Test Campaign',
          metadata: {
            action: 'do_not_disturb',
            status: 'DND.on',
            set_at: '2025-01-08',
            updated_by: { first_name: 'John', last_name: 'Doe' },
          },
        },
      ],
    };

    await nextTick();

    const dndMessage = wrapper.find('[data-testid="dnd-timeline-message"]');
    expect(dndMessage.exists()).toBe(true);
    expect(dndMessage.text()).toBe('DND enabled by John Doe');
  });

  it('should render Removed from Automation timeline message', async () => {
    wrapper = createWrapper(true);
    await flushPromises();

    wrapper.vm.filteredEvents = {
      '2025-01-08': [
        {
          type: 'campaign',
          name: 'removed-event',
          vendor: 'brandbot',
          campaign_name: 'Test Campaign',
          metadata: { action: 'removed', status: 'removed.permanently' },
        },
      ],
    };

    await nextTick();

    const dndMessage = wrapper.find('[data-testid="dnd-timeline-message"]');
    expect(dndMessage.exists()).toBe(true);
    expect(dndMessage.text()).toBe(
      'Removed from Automation - Reentry not permitted'
    );
  });

  it('keeps gender object intact after saving', async () => {
    wrapper = createWrapper();
    await flushPromises();

    const genderSelection = { label: 'Female', value: 'female' };
    wrapper.vm.contact.gender = genderSelection;
    await nextTick();

    await wrapper.vm.save();
    await flushPromises();

    expect(api.editContact).toHaveBeenCalledWith(
      wrapper.vm.contact.id,
      expect.objectContaining({ gender: 'female' })
    );
    expect(wrapper.vm.contact.gender).toEqual(genderSelection);
  });

  describe('contactActionLabel', () => {
    it('should return "Archive Contact"', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.contactActionLabel).toBe('Archive Contact');
    });
  });

  describe('deleteContact', () => {
    let confirmMock;
    let originalConfirm;

    beforeEach(() => {
      originalConfirm = window.confirm;
      confirmMock = jest.fn(() => true);
      window.confirm = confirmMock;
    });

    afterEach(() => {
      window.confirm = originalConfirm;
      jest.clearAllMocks();
    });

    it('should show confirm message with "archive" actionType', () => {
      wrapper = createWrapper(false, false);
      Object.assign(wrapper.vm.contact, {
        id: 1,
        uuid: 'test-uuid-123',
        email: 'test@example.com',
      });

      wrapper.vm.deleteContact();

      expect(confirmMock).toHaveBeenCalled();
      const confirmMessage = confirmMock.mock.calls[0][0];
      expect(confirmMessage).toBe(
        'Are you sure you want to archive this Contact?'
      );
    });
  });

  describe('note timeline item', () => {
    it('renders the note created_at without account timezone conversion', async () => {
      const humanDateTimeMock = jest.fn((d) =>
        moment(d).format('MMM Do Y [at] h:mma')
      );
      mocksOpts.mocks.$filters.humanDateTime = humanDateTimeMock;

      wrapper = createWrapper(true);
      await flushPromises();

      const createdAt = '2026-02-25 19:30:00';

      wrapper.vm.filteredEvents = {
        '2024-06-15': [
          {
            type: 'note',
            created_at: createdAt,
            note: 'A test note',
            note_creator_first_name: 'Jane',
            note_creator_email: 'jane@example.com',
          },
        ],
      };

      await nextTick();

      expect(humanDateTimeMock).toHaveBeenCalledWith(createdAt, false);
      const noteCreatedAt = wrapper.find('[data-testid="note-created-at"]');
      expect(noteCreatedAt.exists()).toBe(true);
      expect(noteCreatedAt.text().replace(/\s+/g, ' ')).toBe(
        'Created on Feb 25th 2026 at 7:30pm'
      );
    });
  });

  describe('Add Note flow', () => {
    it('closes AddNote modal and hides loader on add_note.close', async () => {
      wrapper = createWrapper();

      wrapper.vm.add_note = true;
      await nextTick();

      expect(wrapper.findComponent({ name: 'AddNote' }).exists()).toBe(true);

      wrapper.vm.handleAddNoteClose();
      await nextTick();

      expect(wrapper.vm.add_note).toBe(false);
      expect(wrapper.findComponent({ name: 'AddNote' }).exists()).toBe(false);
    });
  });

  describe('XG-4050: assignee avatar on tasks with no assigned user', () => {
    it('should not render assignee avatar for campaign-created task with no assigned user', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      wrapper.vm.timeline_tab = true;
      wrapper.vm.automations_tab = false;
      wrapper.vm.filteredEvents = {
        '2025-01-08': [
          {
            type: 'campaign',
            metadata: { status: 'created' },
            scheduled_task_id: 1,
            scheduled_task_complete: 0,
            task_phone_call: 0,
            task_name: 'Follow up call',
            task_assigned_user_first_name: null,
            task_assigned_user_last_name: null,
            task_assigned_user_email: null,
            campaign_name: 'Welcome Campaign',
          },
        ],
      };

      await nextTick();

      const taskHeaders = wrapper.findAll('.item-header.task');
      expect(taskHeaders.length).toBe(1);

      const assignee = taskHeaders.at(0).find('.assignee');
      expect(assignee.exists()).toBe(false);
    });

    it('should not render assignee avatar for standalone task with no assigned user', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      wrapper.vm.timeline_tab = true;
      wrapper.vm.automations_tab = false;
      wrapper.vm.filteredEvents = {
        '2025-01-08': [
          {
            type: 'scheduled_task',
            scheduled_task_id: 2,
            scheduled_task_complete: 0,
            task_phone_call: 0,
            task_name: 'Manual follow up',
            task_assigned_user_first_name: null,
            task_assigned_user_last_name: null,
            task_assigned_user_email: null,
          },
        ],
      };

      await nextTick();

      const taskHeaders = wrapper.findAll('.item-header.task');
      expect(taskHeaders.length).toBe(1);

      const assignee = taskHeaders.at(0).find('.assignee');
      expect(assignee.exists()).toBe(false);
    });

    it('should render assignee avatar for campaign-created task with an assigned user', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      wrapper.vm.timeline_tab = true;
      wrapper.vm.automations_tab = false;
      wrapper.vm.filteredEvents = {
        '2025-01-08': [
          {
            type: 'campaign',
            metadata: { status: 'created' },
            scheduled_task_id: 3,
            scheduled_task_complete: 0,
            task_phone_call: 1,
            task_name: 'Call new member',
            task_assigned_user_first_name: 'Jane',
            task_assigned_user_last_name: 'Smith',
            task_assigned_user_email: 'jane@example.com',
            campaign_name: 'Onboarding',
          },
        ],
      };

      await nextTick();

      const taskHeaders = wrapper.findAll('.item-header.task');
      expect(taskHeaders.length).toBe(1);

      const assignee = taskHeaders.at(0).find('.assignee');
      expect(assignee.exists()).toBe(true);
    });

    it('should render assignee avatar for campaign-created task with email-only assignee', async () => {
      wrapper = createWrapper(true);
      await flushPromises();

      wrapper.vm.timeline_tab = true;
      wrapper.vm.automations_tab = false;
      wrapper.vm.filteredEvents = {
        '2025-01-08': [
          {
            type: 'campaign',
            metadata: { status: 'created' },
            scheduled_task_id: 4,
            scheduled_task_complete: 0,
            task_phone_call: 0,
            task_name: 'Email-only assignee task',
            task_assigned_user_first_name: null,
            task_assigned_user_last_name: null,
            task_assigned_user_email: 'assignee@example.com',
            campaign_name: 'Onboarding',
          },
        ],
      };

      await nextTick();

      const taskHeaders = wrapper.findAll('.item-header.task');
      expect(taskHeaders.length).toBe(1);

      const assignee = taskHeaders.at(0).find('.assignee');
      expect(assignee.exists()).toBe(true);
      expect(
        assignee.findComponent({ name: 'BBAvatar' }).props('username')
      ).toBe('assignee@example.com');
    });
  });
});
