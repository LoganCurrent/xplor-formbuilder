import { shallowMount } from '@vue/test-utils';
import AnsweredWaiver from '@/components/Contacts/ContactLists/Conditions/AnsweredWaiver.vue';
import * as api from '@/api';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  getWaiversSmall: jest.fn(() => Promise.resolve()),
  getFormFields: jest.fn(() => Promise.resolve()),
  fetchFormCustomAnswers: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));
let mockedWaiversData = {
  waivers: [
    {
      id: 663,
      uuid: '7302c598-ab99-4091-9090-69850d4dc50e',
      legacy: false,
      waiver: true,
      account_id: 3495,
      account_uuid: 'e0b085c2-a934-4511-9b61-1dd6db3008cc',
      name: 'bbe-3715-1',
      email: null,
      fields: [
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: true,
          type: 'text',
          required: false,
          index: 23,
          options: [
            {
              url: '',
            },
          ],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: true,
          type: 'text',
          required: false,
          index: 24,
          options: [
            {
              url: '',
            },
          ],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: true,
          type: 'text',
          required: false,
          index: 25,
          options: [
            {
              url: '',
            },
          ],
        },
        {
          order: 27,
          id: 'custom_what-is-your-fake-name',
          type: 'text',
          label: 'What is your fake name?',
          required: true,
          include: true,
          index: 26,
        },
        {
          order: 28,
          id: 'custom_how-do-you-like-us-now',
          type: 'rating',
          label: 'How do you like us now?',
          required: true,
          include: true,
          low: 'Bad',
          high: 'Good',
        },
      ],

      published: true,
    },
    {
      id: 653,
      uuid: 'a22d480e-347c-4959-99e7-6d5d179f5aed',
      legacy: false,
      waiver: true,
      account_id: 3495,
      account_uuid: 'e0b085c2-a934-4511-9b61-1dd6db3008cc',
      name: 'Old waiver',
      email: null,
      fields: [
        {
          order: 1,
          id: 'first_name',
          label: 'First Name',
          include: true,
          type: 'text',
          required: true,
          index: 0,
        },
        {
          order: 2,
          id: 'last_name',
          label: 'Last Name',
          include: true,
          type: 'text',
          required: true,
          index: 1,
        },
        {
          order: 3,
          id: 'email',
          label: 'Email Address',
          include: true,
          type: 'email',
          required: true,
          index: 2,
        },
        {
          order: 4,
          id: 'phone',
          label: 'Phone Number',
          include: false,
          type: 'tel',
          required: true,
          index: 3,
        },
        {
          order: 5,
          id: 'password',
          label: 'Password',
          include: false,
          type: 'password',
          required: false,
          index: 4,
        },
        {
          order: 6,
          id: 'address_1',
          label: 'Address 1',
          include: false,
          type: 'text',
          required: false,
          index: 5,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: false,
          type: 'text',
          required: false,
          index: 6,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: false,
          type: 'text',
          required: false,
          index: 7,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: false,
          type: 'text',
          required: false,
          index: 8,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: false,
          type: 'text',
          required: false,
          index: 9,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: false,
          type: 'dropdown',
          required: false,
          index: 10,
        },
        {
          order: 12,
          id: 'birthday',
          label: 'Birthday',
          include: false,
          type: 'birthday',
          required: false,
          index: 11,
        },
        {
          order: 13,
          id: 'emg_email',
          label: 'Emergency Contact Email',
          include: false,
          type: 'email',
          required: false,
          index: 12,
        },
        {
          order: 14,
          id: 'emg_name',
          label: 'Emergency Contact Name',
          include: false,
          type: 'text',
          required: false,
          index: 13,
        },
        {
          order: 15,
          id: 'emg_phone',
          label: 'Emergency Contact Phone',
          include: false,
          type: 'tel',
          required: false,
          index: 14,
        },
        {
          order: 16,
          id: 'emg_relationship',
          label: 'Emergency Contact Relationship',
          include: false,
          type: 'text',
          required: false,
          index: 15,
        },
        {
          order: 17,
          id: 'referral_source',
          label: 'Referral Source',
          include: false,
          type: 'text',
          required: false,
          index: 16,
        },
        {
          order: 18,
          id: 'home_location',
          label: 'Home Location',
          include: false,
          type: 'dropdown',
          required: false,
          options: [],
          index: 17,
        },
        {
          order: 19,
          id: 'mt_opt_in_sms',
          label: 'SMS Notifications',
          include: false,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
          index: 18,
        },
        {
          order: 20,
          id: 'mt_opt_in_email',
          label: 'Email Notifications',
          include: false,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
          index: 19,
        },
        {
          order: 21,
          id: 'mt_terms_and_service',
          label: 'Terms and Conditions',
          options: [
            {
              label:
                'I agree to electronically signing the Terms of Service and Privacy Policy.',
              value: 1,
              terms_of_service_url: '',
              privacy_policy_url: '',
            },
          ],
          include: false,
          type: 'multi',
          required: false,
          index: 20,
        },
        {
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: false,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: false,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: true,
          type: 'text',
          required: false,
          index: 23,
          options: [
            {
              url: '',
            },
          ],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: true,
          type: 'text',
          required: false,
          index: 24,
          options: [
            {
              url: '',
            },
          ],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: true,
          type: 'text',
          required: false,
          index: 25,
          options: [
            {
              url: '',
            },
          ],
        },
      ],
      settings: {
        sync: {
          active: false,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'marianatek',
        },
        fields: [
          {
            id: 'first_name',
            type: 'text',
            index: 0,
            label: 'First Name',
            order: 1,
            include: true,
            required: true,
          },
          {
            id: 'last_name',
            type: 'text',
            index: 1,
            label: 'Last Name',
            order: 2,
            include: true,
            required: true,
          },
          {
            id: 'email',
            type: 'email',
            index: 2,
            label: 'Email Address',
            order: 3,
            include: true,
            required: true,
          },
          {
            id: 'phone',
            type: 'tel',
            index: 3,
            label: 'Phone Number',
            order: 4,
            include: false,
            required: true,
          },
          {
            id: 'password',
            type: 'password',
            index: 4,
            label: 'Password',
            order: 5,
            include: false,
            required: false,
          },
          {
            id: 'address_1',
            type: 'text',
            index: 5,
            label: 'Address 1',
            order: 6,
            include: false,
            required: false,
          },
          {
            id: 'address_2',
            type: 'text',
            index: 6,
            label: 'Address 2',
            order: 7,
            include: false,
            required: false,
          },
          {
            id: 'city',
            type: 'text',
            index: 7,
            label: 'City',
            order: 8,
            include: false,
            required: false,
          },
          {
            id: 'state',
            type: 'text',
            index: 8,
            label: 'State',
            order: 9,
            include: false,
            required: false,
          },
          {
            id: 'zipcode',
            type: 'text',
            index: 9,
            label: 'Zipcode / Postal Code',
            order: 10,
            include: false,
            required: false,
          },
          {
            id: 'country',
            type: 'dropdown',
            index: 10,
            label: 'Country',
            order: 11,
            include: false,
            required: false,
          },
          {
            id: 'birthday',
            type: 'birthday',
            index: 11,
            label: 'Birthday',
            order: 12,
            include: false,
            required: false,
          },
          {
            id: 'emg_email',
            type: 'email',
            index: 12,
            label: 'Emergency Contact Email',
            order: 13,
            include: false,
            required: false,
          },
          {
            id: 'emg_name',
            type: 'text',
            index: 13,
            label: 'Emergency Contact Name',
            order: 14,
            include: false,
            required: false,
          },
          {
            id: 'emg_phone',
            type: 'tel',
            index: 14,
            label: 'Emergency Contact Phone',
            order: 15,
            include: false,
            required: false,
          },
          {
            id: 'emg_relationship',
            type: 'text',
            index: 15,
            label: 'Emergency Contact Relationship',
            order: 16,
            include: false,
            required: false,
          },
          {
            id: 'referral_source',
            type: 'text',
            index: 16,
            label: 'Referral Source',
            order: 17,
            include: false,
            required: false,
          },
          {
            id: 'home_location',
            type: 'dropdown',
            index: 17,
            label: 'Home Location',
            order: 18,
            include: false,
            options: [],
            required: false,
          },
          {
            id: 'mt_opt_in_sms',
            type: 'multi',
            index: 18,
            label: 'SMS Notifications',
            order: 19,
            include: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via sms',
              },
            ],
            required: false,
          },
          {
            id: 'mt_opt_in_email',
            type: 'multi',
            index: 19,
            label: 'Email Notifications',
            order: 20,
            include: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via email',
              },
            ],
            required: false,
          },
          {
            id: 'mt_terms_and_service',
            type: 'multi',
            index: 20,
            label: 'Terms and Conditions',
            order: 21,
            include: false,
            options: [
              {
                label:
                  'I agree to electronically signing the Terms of Service and Privacy Policy.',
                value: 1,
                privacy_policy_url: '',
                terms_of_service_url: '',
              },
            ],
            required: false,
          },
          {
            id: 'opt_in_email',
            type: 'checkbox',
            group: 'optin',
            index: 21,
            label: 'Email Marketing Consent Checkbox',
            order: 1000,
            include: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via email',
              },
            ],
            required: false,
          },
          {
            id: 'opt_in_sms',
            type: 'checkbox',
            group: 'optin',
            index: 22,
            label: 'Text Marketing Consent Checkbox',
            order: 1001,
            include: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via sms',
              },
            ],
            required: false,
          },
          {
            id: 'utm_campaign',
            type: 'text',
            index: 23,
            label: 'UTM Campaign',
            order: 1111,
            include: true,
            options: [
              {
                url: '',
              },
            ],
            required: false,
          },
          {
            id: 'utm_medium',
            type: 'text',
            index: 24,
            label: 'UTM Medium',
            order: 1112,
            include: true,
            options: [
              {
                url: '',
              },
            ],
            required: false,
          },
          {
            id: 'utm_source',
            type: 'text',
            index: 25,
            label: 'UTM Source',
            order: 1113,
            include: true,
            options: [
              {
                url: '',
              },
            ],
            required: false,
          },
        ],
        vanity: 'old-waiver-fNJo0Y',
        redirect: {
          url: '',
          active: false,
          message: 'You have successfully completed your form!',
        },
        template: {
          id: 1,
          btn_text: 'Submit Something',
          'key-logo':
            'https://forms.dev.xplorcs.com/brandbot-dev/images/7bfe58d0-d906-4305-87fb-42674f6e30ac-logo.png',
          btn_color: '#FF3535',
          'key-logo-width': '202',
          'key-page-color': '#F3F7F9',
          'key-page-header-color': '#FFFFFF',
        },
        marketing: {
          pixel: '',
        },
        signature: true,
        notification: {
          email: '',
          active: false,
        },
        referral_types: [],
        liability_waiver: '<p>something</p>',
        subdomain: 'brandbot-dev',
      },
      published: true,
      created_at: '2024-07-17T08:06:34.000Z',
      updated_at: '2024-07-26T15:14:18.035Z',
      deleted_at: null,
      parent_form_id: null,
    },
  ],
};
let mockedCondition = {
  id: 56,
  uuid: '7302c598-ab99-4091-9090-69850d4dc50e',
  name: 'Answered a BrandBot Sign Up Form',
  description: 'Contacts that answered a BrandBot Sign Up Form.',
  long_description: 'Contacts that answered a BrandBot Sign Up Form.',
  category: 'profile',
  unique: false,
  vendor: 'brandbot',
};

describe('AnsweredWaiver', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks({
      getters: { ConditionsWaiver: [] },
    });
    mockStore = mocksOpts.mocks.$store;

    const mockgetWaiversSmall = jest.spyOn(api, 'getWaiversSmall');
    const mockgetFormFields = jest.spyOn(api, 'getFormFields');
    const mockfetchFormCustomAnswers = jest.spyOn(
      api,
      'fetchFormCustomAnswers'
    );
    mockgetWaiversSmall.mockResolvedValue(mockedWaiversData);
    mockgetFormFields.mockResolvedValue({});
    mockfetchFormCustomAnswers.mockResolvedValue(['option 1']);
  });

  it('it loads all the forms ', async () => {
    wrapper = shallowMount(AnsweredWaiver, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });
    await nextTick();
    expect(mockStore.dispatch).toHaveBeenCalledWith(
      'getAllSegmentWaivers',
      mockedWaiversData.waivers
    );
    const btn = wrapper.find('[data-test-answered-waiver-save-btn]');
    expect(btn.element.disabled).toBe(true);
    expect(wrapper.find('[data-test-answered-waiver]').exists()).toBe(true);
    expect(wrapper.find('[data-test-answered-waiver-name]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-answered-waiver-question]').exists()).toBe(
      false
    );
  });
  it('handles form submission correctly', async () => {
    const wrapper = shallowMount(AnsweredWaiver, {
      ...mocksOpts,
      propsData: { condition: mockedCondition },
    });
    wrapper.setData({
      selected_form: null,
      answered_custom: true,
      selected_field: { id: 'field1' },
      comparison: null,
      answer: 'Some answer',
    });
    await wrapper.vm.commitCondition();

    expect(EventBus.$emit).toHaveBeenCalledWith(
      'conditions_selection.commit',
      expect.objectContaining({
        answer: 'Some answer',
        answer_2: null,
        answered_custom: true,
        comparison: null,
        condition: {
          name: 'Answered a BrandBot Sign Up Form',
          unique: false,
          uuid: '7302c598-ab99-4091-9090-69850d4dc50e',
        },
        field: { id: 'field1' },
        form: null,
        option: null,
      })
    );
  });

  it('save this conditon button should be disabled', () => {
    const wrapper = shallowMount(AnsweredWaiver, {
      ...mocksOpts,
      propsData: { condition: mockedCondition },
    });
    wrapper.setData({
      selected_form: null,
      answered_custom: false,
      selected_field: null,
      comparison: null,
      answer: 'Some answer',
    });
    expect(wrapper.find('[data-test-answered-waiver-save-btn]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-answered-waiver-save-btn]').element.disabled
    ).toBe(true);
  });

  it('save this conditon button should be disabled if answer is empty', () => {
    const wrapper = shallowMount(AnsweredWaiver, {
      ...mocksOpts,
      propsData: { condition: mockedCondition },
    });
    wrapper.setData({
      selected_form: null,
      answered_custom: true,
      selected_field: {},
      comparison: null,
      answer: '',
    });
    expect(wrapper.find('[data-test-answered-waiver-save-btn]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-answered-waiver-save-btn]').element.disabled
    ).toBe(true);
  });
});
