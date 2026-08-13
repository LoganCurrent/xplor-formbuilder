import { shallowMount } from '@vue/test-utils';
import AnsweredAForm from '@/components/Contacts/ContactLists/Conditions/AnsweredAForm.vue';
import * as api from '@/api';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  getFormsSmall: jest.fn(() => Promise.resolve()),
  getFormFields: jest.fn(() => Promise.resolve()),
  fetchFormCustomAnswers: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));
let mockedFormData = {
  forms: [
    {
      id: 43,
      uuid: '00754240-d637-4fb8-b04a-e5403ba0e160',
      legacy: false,
      waiver: false,
      account_id: 3494,
      account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
      name: 'abc',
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
          include: true,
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
          include: true,
          type: 'text',
          required: false,
          index: 5,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: true,
          type: 'text',
          required: false,
          index: 6,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: true,
          type: 'text',
          required: false,
          index: 7,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: true,
          type: 'text',
          required: false,
          index: 8,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: true,
          type: 'text',
          required: false,
          index: 9,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: true,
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
        {
          order: 28,
          id: 'custom_hello-world-test',
          type: 'text',
          label: 'hello world test',
          required: false,
          include: true,
        },
      ],
      settings: {
        subdomain: 'lp-mt-hq',
        referral_types: [],
        vanity: 'abc-oguR3p',
        template: {
          'key-logo':
            'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
          'key-logo-width': '200',
          'key-page-header-color': '#FFFFFF',
          'key-page-color': 'rgba(177, 107, 107, 1)',
          recaptcha_hosted_key: '6LfiMOkgAAAAAEdxZohtE4nJxU-AHK4Aa6MujWyG',
          recaptcha_key: '6Ld4ROEgAAAAANergsQXt3ntmMoWhwALgFnsHNvE',
          use_recaptcha: false,
          id: 1,
          btn_text: 'Submit',
          btn_color: '#35baff',
        },
        redirect: {
          active: false,
          message: 'You have successfully completed your form!',
          url: '',
        },
        sync: {
          active: false,
          home_location: {
            default: true,
            default_location_id: null,
            options: [],
          },
          vendor: 'marianatek',
        },
        notification: {
          email: '',
          active: false,
        },
        marketing: {
          pixel: '',
        },
        liability_waiver: '',
        signature: false,
        creditAction: {
          creditId: null,
          quantity: null,
          daysUntilExpiration: null,
          reason: null,
        },
      },
      published: true,
      created_at: '2024-06-28T07:49:34.857Z',
      updated_at: '2024-07-11T06:55:58.324Z',
      deleted_at: null,
      parent_form_id: null,
    },
    {
      id: 42,
      uuid: '1638abd5-2d87-490c-9b9d-079ade6e0f97',
      legacy: false,
      waiver: false,
      account_id: 3494,
      account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
      name: 'zfg',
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
          include: true,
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
          include: true,
          type: 'text',
          required: false,
          index: 5,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: true,
          type: 'text',
          required: false,
          index: 6,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: true,
          type: 'text',
          required: false,
          index: 7,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: true,
          type: 'text',
          required: false,
          index: 8,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: true,
          type: 'text',
          required: false,
          index: 9,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: true,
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
        {
          order: 27,
          id: 'custom_select-multiple-options',
          type: 'multi',
          label: 'Select multiple options',
          required: false,
          include: true,
          options: [
            {
              label: 'Option 1',
            },
            {
              label: 'Option 2',
            },
            {
              label: 'Option 3',
            },
          ],
          index: 26,
        },
        {
          order: 28,
          id: 'custom_choose-one',
          type: 'dropdown',
          label: 'Choose one ',
          required: false,
          include: true,
          options: [
            {
              label: 'Delhi',
            },
            {
              label: 'Pune',
            },
            {
              label: 'New York',
            },
          ],
        },
      ],
      settings: {
        subdomain: 'lp-mt-hq',
        referral_types: [],
        vanity: 'zfg-c1u1XT',
        template: {
          'key-logo':
            'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
          'key-logo-width': '200',
          'key-page-color': '#BF2A2A',
          'key-page-header-color': '#FFFFFF',
          btn_color: '#35baff',
          btn_text: 'Submit',
          id: 1,
        },
        redirect: {
          active: false,
          message: 'You have successfully completed your form!',
          url: '',
        },
        sync: {
          vendor: 'marianatek',
          active: false,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
        },
        notification: {
          email: '',
          active: false,
        },
        marketing: {
          pixel: '',
        },
        liability_waiver: '',
        signature: false,
      },
      published: true,
      created_at: '2024-06-19T09:36:10.284Z',
      updated_at: '2024-08-08T04:38:28.078Z',
      deleted_at: null,
      parent_form_id: null,
    },
    {
      id: 34,
      uuid: '4cac693a-ad2c-47ea-bc09-ab40339d444b',
      legacy: false,
      waiver: false,
      account_id: 3494,
      account_uuid: 'bf02f85b-84d8-4a33-ae29-8414846aee36',
      name: 'test',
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
          include: true,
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
          include: true,
          type: 'text',
          required: false,
          index: 5,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: true,
          type: 'text',
          required: false,
          index: 6,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: true,
          type: 'text',
          required: false,
          index: 7,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: true,
          type: 'text',
          required: false,
          index: 8,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: true,
          type: 'text',
          required: false,
          index: 9,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: true,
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
        {
          order: 27,
          id: 'custom_jkjlnl',
          type: 'multi',
          label: 'jkjlnl',
          required: false,
          include: true,
          options: [
            {
              label: 'Option 1',
            },
            {
              label: 'Option 2',
            },
            {
              label: 'Option 3',
            },
            {
              label: 'Option 4',
            },
          ],
          index: 26,
        },
        {
          order: 28,
          id: 'custom_h',
          type: 'text',
          label: 'h',
          required: false,
          include: true,
          index: 27,
        },
        {
          order: 29,
          id: 'custom_rate',
          type: 'rating',
          label: 'rate',
          required: false,
          include: true,
          low: 'Bad',
          high: 'Good',
          index: 28,
        },
      ],
      settings: {
        subdomain: 'lp-mt-hq',
        referral_types: [],
        vanity: 'test-PjMyou',
        template: {
          'key-logo':
            'https://assets.brandbot.com/accounts/3494/0bcf039c-348f-442c-9b67-80bb0abb832b.svg',
          'key-logo-width': '200',
          'key-page-color': '#BF2A2A',
          'key-page-header-color': '#FFFFFF',
          btn_color: '#35baff',
          btn_text: 'Submit',
          id: 1,
        },
        redirect: {
          active: false,
          message: 'You have successfully completed your form!',
          url: '',
        },
        sync: {
          vendor: 'marianatek',
          active: false,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
        },
        notification: {
          email: '',
          active: false,
        },
        marketing: {
          pixel: '',
        },
        liability_waiver: '',
        signature: false,
        pixel: {
          id: 'umesh',
          pageview: true,
          lead: true,
        },
      },
      published: true,
      created_at: '2024-06-06T21:35:22.489Z',
      updated_at: '2024-07-09T11:06:42.527Z',
      deleted_at: null,
      parent_form_id: null,
    },
  ],
  ask_subdomain: false,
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
  created_at: '2019-06-13 12:59:13',
  updated_at: '2019-06-13 12:59:13',
  deleted_at: null,
  real_time: false,
  is_logging_dev_version: false,
  run_dev_version_only: false,
  external_access_group_id: null,
};

describe('AnsweredAForm', () => {
  let wrapper;
  let mockDispatch;
  let mocksOpts;
  beforeEach(() => {
    jest.clearAllMocks();
    mockDispatch = jest.fn();
    mocksOpts = createDefaultMocks({
      getters: {
        featureFlags: {
          newCustomAutomationSegment: false,
          autoClearConditionOptions: false,
        },
        ConditionsForms: [],
      },
    });
    mocksOpts.mocks.$store.dispatch = mockDispatch;
    const mockgetFormsSmall = jest.spyOn(api, 'getFormsSmall');
    const mockgetFormFields = jest.spyOn(api, 'getFormFields');
    const mockfetchFormCustomAnswers = jest.spyOn(
      api,
      'fetchFormCustomAnswers'
    );
    mockgetFormsSmall.mockResolvedValue(mockedFormData);
    mockgetFormFields.mockResolvedValue({});
    mockfetchFormCustomAnswers.mockResolvedValue(['option 1']);
  });

  it('it loads all the forms ', async () => {
    wrapper = shallowMount(AnsweredAForm, {
      ...mocksOpts,
      propsData: {
        condition: mockedCondition,
        editedRule: null,
      },
    });
    await nextTick();
    expect(mockDispatch).toHaveBeenCalledWith(
      'getAllSegmentForms',
      expect.anything()
    );
    const btn = wrapper.find('[data-test-answered-form-save-btn]');
    expect(btn.element.hasAttribute('disabled')).toBe(true);
    expect(wrapper.find('[data-test-answered-form]').exists()).toBe(true);
    expect(wrapper.find('[ data-test-answered-form-name]').exists()).toBe(true);
    expect(wrapper.find('[data-test-answered-form-question]').exists()).toBe(
      false
    );
  });

  it('handles form submission correctly', async () => {
    const wrapper = shallowMount(AnsweredAForm, {
      ...mocksOpts,
      propsData: { condition: mockedCondition },
    });
    wrapper.setData({
      selected_forms: [{}],
      answered_custom: true,
      selected_field: { id: 'field1' },
      answer: 'Some answer',
    });
    await wrapper.vm.commitCondition();

    expect(EventBus.$emit).toHaveBeenCalledWith(
      'conditions_selection.commit',
      expect.objectContaining({
        answered_custom: true,
        form: wrapper.vm.selected_forms[0],
        field: wrapper.vm.selected_field,
        answer: wrapper.vm.answer,
        multiselect: 0,
      })
    );
  });

  it('save this conditon button should be disabled', () => {
    const wrapper = shallowMount(AnsweredAForm, {
      ...mocksOpts,
      propsData: { condition: mockedCondition },
    });
    wrapper.setData({
      selected_forms: {},
      answered_custom: false,
      selected_field: null,
      comparison: null,
      answer: 'Some answer',
    });
    expect(wrapper.find('[data-test-answered-form-save-btn]').exists()).toBe(
      true
    );
    expect(
      wrapper
        .find('[data-test-answered-form-save-btn]')
        .element.hasAttribute('disabled')
    ).toBe(true);
  });
});
