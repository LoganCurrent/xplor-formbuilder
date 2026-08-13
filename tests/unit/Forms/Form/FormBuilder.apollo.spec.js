import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import FormBuilder from '@/components/Forms/Form/FormBuilder.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import * as formsApi from '@/api/forms.api';

describe('FormBuilder.vue', () => {
  const props = {
    form: {
      id: '123',
      access: 'READ_ONLY',
      settings: {
        sync: {
          active: true,
          vendor: 'marianatek',
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
        },
      },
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
          label: 'Zipcode \\/ Postal Code',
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
          include: true,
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
          order: 1002,
          id: 'mt_opt_in_sms',
          label: 'SMS Notifications',
          include: true,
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
          order: 1003,
          id: 'mt_opt_in_email',
          label: 'Email Notifications',
          include: true,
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
          order: 1004,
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
          include: true,
          type: 'multi',
          required: true,
          index: 20,
        },
        {
          order: 27,
          id: 'custom_yo',
          type: 'multi',
          label: 'yo',
          required: true,
          include: true,
          options: [{ label: 'yo' }, { label: 'yoyo' }],
          index: 21,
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
          index: 22,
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
          index: 23,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: true,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: '' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: true,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: '' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: true,
          type: 'text',
          required: false,
          index: 26,
          options: [{ url: '' }],
        },
      ],
    },
  };

  it('populates call-to-action button color from form settings on load', async () => {
    const updateSpy = jest
      .spyOn(formsApi, 'updateForm')
      .mockResolvedValue(undefined);

    try {
      const expectedColor = '#aabbcc';
      const propsWithButtonColor = {
        form: {
          ...props.form,
          settings: {
            ...props.form.settings,
            template: {
              ...props.form.settings.template,
              btn_color: expectedColor,
              btn_text: 'Send it',
            },
          },
        },
      };

      const { container } = render(FormBuilder, {
        props: propsWithButtonColor,
        ...createDefaultMocks(),
      });

      await waitFor(() => {
        const colorInput = container.querySelector(
          '[data-test-call-to-action-color-picker]'
        );
        expect(colorInput).toBeTruthy();
        expect(colorInput).toHaveAttribute('value', expectedColor);
      });
    } finally {
      updateSpy.mockRestore();
    }
  });

  it('all the address fields get included if the primary address fields is included', async () => {
    const spy = jest.spyOn(formsApi, 'updateForm');

    render(FormBuilder, {
      props,
      ...createDefaultMocks(),
    });

    const toggle = await screen.findByTestId('address-include-switch');

    await waitFor(() => {
      const input = toggle.querySelector('input');
      input.checked = true;
      fireEvent.update(input, true);
    });

    expect(spy).toHaveBeenCalled();
    const [[, payload]] = spy.mock.calls;
    const updatedFields = JSON.parse(payload.fields);

    const includedFields = updatedFields
      .filter((field) =>
        [
          'address_1',
          'address_2',
          'city',
          'state',
          'zipcode',
          'country',
        ].includes(field.id)
      )
      .every((field) => field.include);
    expect(includedFields).toBeTruthy();
  });
});
