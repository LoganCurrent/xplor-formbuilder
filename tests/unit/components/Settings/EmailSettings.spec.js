import authAxios from '@/api/AuthAxios';
import EmailSettings from '@/components/Settings/EmailSettings.vue';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/vue';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
const minimalMetadataForDisableFieldTests = {
  account_emails_metadata: {
    id: 1,
    from_name: 'N',
    from_address: { id: 1, email: 'a@b.com' },
    replyto_address: 'r@b.com',
    name_footer: 'Co',
  },
};

function mountWithStore({
  disableDefaultEmailEdit,
  isMT,
  isHQ = true,
  isChild = false,
}) {
  const mocksOpts = createDefaultMocks({
    featureFlags: { disableDefaultEmailEdit },
    getters: { isMT, isHQ },
  });
  // Clone current_account so we do not mutate shared DEFAULT_USER_STATE.
  mocksOpts.mocks.$store.state.user.current_account = {
    ...mocksOpts.mocks.$store.state.user.current_account,
    is_child: isChild,
  };
  return shallowMount(EmailSettings, {
    ...mocksOpts,
  });
}

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

const accountEmailsMetadataResponse = {
  account_emails_metadata: {
    id: 3383,
    uuid: '0197ddf7-5ed5-4467-a2c4-f6f95691fa70',
    account_id: 3494,
    from_address: 'tauren@brandbot.com',
    from_name: 'Xplor Growth HQ! - HQ',
    replyto_address: 'tauren@brandbot.com',
    logo: 'https://assets.brandbot.com/accounts/3494/ce660b48-849e-494f-b21d-dd5d6805ecd0.png',
    website_url: 'https://brandbot.dev.marianatools.com/?_mt=%2Fbuy%2F',
    primary_color: '#dede12',
    secondary_color: '#1d5e24',
    logo_width: '20px',
    logo_background: '#1b6ec1',
    logo_vertical_padding: '20px',
    header_font_family: "'Syne', sans-serif",
    header_color: '#969635',
    subtitle_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
    subtitle_color: '#4A4A4A',
    paragraph_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
    paragraph_color: '#4A4A4A',
    button_background: '#a8a860',
    button_color: '#355bce',
    button_font_family: 'Ubuntu, Helvetica, Arial, sans-serif',
    button_font_size: '14px',
    button_font_weight: 'normal',
    button_border_type: 'Solid',
    button_border_width: '4px',
    button_border_color: '#1500ff',
    button_border_radius: '3px',
    button_inner_padding_vertical: '10px',
    button_inner_padding_horizontal: '25px',
    button_text_transform: 'none',
    email_background_color: '#7c2f7c',
    page_color: '#4991b6',
    header_text_transform: 'none',
    header_letter_spacing: '0px',
    subheader_text_transform: 'none',
    subheader_letter_spacing: '0px',
    email_footer:
      '[{"tagName":"mj-wrapper","attributes":{"padding":"0","css-class":"bb-edit bb-hover bb-delete bb-uuid-7697ab17-93de-432a-b9c1-5062d5ee1857 bb-footer mj-wrapper bb-do-not-find","background-color":"#000000"},"children":[{"tagName":"mj-section","attributes":{"padding":"0","padding-top":"40px"},"children":[{"tagName":"mj-column","children":[{"tagName":"mj-text","attributes":{"font-size":"10px","align":"center","font-weight":"normal","padding":"0px","color":"gray","font-family":"Helvetica, Arial, sans-serif"},"content":"MT Staging HQ | 1717 K St NW, Suite 1100, Washington DC 20006 US"},{"tagName":"mj-text","attributes":{"font-size":"12px","align":"center","padding":"10px 0px 30px 0px","color":"gray","font-family":"Helvetica, Arial, sans-serif","text-decoration":"underline"},"content":"<a href=\\"__unsubscribe_url__\\" target=\\"_blank\\" style=\\"color: grey;\\">Unsubscribe</a>"}],"attributes":[]}]}]}]',
    name_footer: 'MT Staging HQ',
    lp_button_color: null,
    lp_page_color: '#4991b6',
    lp_email: 'tauren@brandbot.com',
    lp_phone: null,
    lp_logo:
      'https://assets.brandbot.com/accounts/3494/c4b9011c-0dad-4f6d-8309-1c260ffd5460.png',
    lp_logo_width: '20px',
    created_at: '2022-02-03 03:13:00',
    updated_at: '2026-03-10 22:41:11',
    deleted_at: null,
  },
};

describe('EmailSettings.vue', () => {
  const mocksOpts = createDefaultMocks();

  const renderComponent = () => {
    return render(EmailSettings, {
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setupIntegrationsAuthAxiosGet({
      'accounts/account-email-metadata': accountEmailsMetadataResponse,
      'verified-emails': { emails: [] },
    });
    setupIntegrationsAuthAxiosPut({
      'accounts/account-email-metadata/*': { message: 'Settings saved.' },
    });
    setupIntegrationsAuthAxiosDelete({
      'verified-emails/*': { message: 'Email removed.' },
    });
    setupIntegrationsAuthAxiosPost({
      'verified-emails/*/resend': { message: 'Verification email sent.' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('disableField', () => {
    beforeEach(() => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata':
            minimalMetadataForDisableFieldTests,
          'verified-emails': { emails: [{ id: 1, email: 'a@b.com' }] },
        },
        { mergeDefaults: true }
      );
    });

    it.each([
      [true, true, true],
      [false, true, false],
      [false, false, true],
      [false, false, false],
    ])(
      'is %s when disableDefaultEmailEdit=%s and isMT=%s',
      async (expected, disableDefaultEmailEdit, isMT) => {
        const wrapper = mountWithStore({ disableDefaultEmailEdit, isMT });
        await flushPromises();
        await nextTick();

        expect(wrapper.vm.disableField).toBe(expected);
        wrapper.unmount();
      }
    );

    // XPL-1889: Mini HQ (franchise + is_child) has no MT Sites/Location path
    // to manage default From email, so BrandBot must allow editing.
    it('is false for Mini HQ even when disableDefaultEmailEdit and isMT are true', async () => {
      const wrapper = mountWithStore({
        disableDefaultEmailEdit: true,
        isMT: true,
        isHQ: true,
        isChild: true,
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.disableField).toBe(false);
      wrapper.unmount();
    });

    it('remains true for top-level HQ (not Mini HQ) when disableDefaultEmailEdit and isMT are true', async () => {
      const wrapper = mountWithStore({
        disableDefaultEmailEdit: true,
        isMT: true,
        isHQ: true,
        isChild: false,
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.disableField).toBe(true);
      wrapper.unmount();
    });

    it('remains true for studio child (not HQ) when disableDefaultEmailEdit and isMT are true', async () => {
      const wrapper = mountWithStore({
        disableDefaultEmailEdit: true,
        isMT: true,
        isHQ: false,
        isChild: true,
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.disableField).toBe(true);
      wrapper.unmount();
    });

    it('enables Set as default for Mini HQ when disableDefaultEmailEdit and isMT are true', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': {
            account_emails_metadata: {
              id: 1,
              from_name: 'Mini HQ',
              from_address: 'default@example.com',
              replyto_address: 'reply@example.com',
              name_footer: 'Co',
            },
          },
          'verified-emails': {
            emails: [
              {
                id: 1,
                email: 'default@example.com',
                confirmed: true,
                is_default: true,
              },
              {
                id: 2,
                email: 'other@example.com',
                confirmed: true,
                is_default: false,
              },
            ],
          },
        },
        { mergeDefaults: true }
      );

      const mocksOpts = createDefaultMocks({
        featureFlags: { disableDefaultEmailEdit: true },
        getters: { isMT: true, isHQ: true },
      });
      // Clone current_account so we do not mutate shared DEFAULT_USER_STATE.
      mocksOpts.mocks.$store.state.user.current_account = {
        ...mocksOpts.mocks.$store.state.user.current_account,
        is_child: true,
      };

      render(EmailSettings, { ...mocksOpts });
      await flushPromises();

      const setDefaultButton = await screen.findByRole('button', {
        name: /Set as default/i,
      });
      expect(setDefaultButton).not.toBeDisabled();
    });
  });

  describe('when API returns null for account_emails_metadata', () => {
    it('shows an error message', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': {
            account_emails_metadata: null,
          },
        },
        { mergeDefaults: true }
      );

      renderComponent();
      await flushPromises();

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message:
            'No email metadata found, account not setup for email sending.',
        });
      });
    });
  });

  describe('when API returns account_emails_metadata', () => {
    it('renders Default Sending Profile and Footer Settings without showing an error', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [{ id: 1, email: 'tauren@brandbot.com' }],
          },
        },
        { mergeDefaults: true }
      );

      renderComponent();
      await flushPromises();

      await waitFor(() => {
        expect(screen.getByText('Default Sending Profile')).toBeInTheDocument();
      });
      expect(screen.getByText('Default From Name')).toBeInTheDocument();
      const defaultSendingForm = screen
        .getByText('Default From Name')
        .closest('form');
      expect(defaultSendingForm).toBeTruthy();
      expect(
        within(defaultSendingForm).getByText('Default From Address')
      ).toBeInTheDocument();
      expect(screen.getByText('Default Reply-To')).toBeInTheDocument();
      expect(screen.getByText('Footer Settings')).toBeInTheDocument();
      expect(screen.getByText('Company Name')).toBeInTheDocument();
      expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'error',
          message:
            'No email metadata found, account not setup for email sending.',
        })
      );
    });

    it('shows BMS helper next to Reply-To when disableDefaultEmailEdit and isMT', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [{ id: 1, email: 'tauren@brandbot.com' }],
          },
        },
        { mergeDefaults: true }
      );

      const opts = createDefaultMocks();
      opts.mocks.$store.getters.isMT = true;
      opts.mocks.$store.getters.featureFlags.disableDefaultEmailEdit = true;

      render(EmailSettings, { ...opts });
      await flushPromises();

      const helperCopy =
        '(This value can be updated from your BMS - Mariana Tek).';

      await waitFor(() => {
        expect(screen.getAllByText(helperCopy)).toHaveLength(2);
      });
    });

    it('disables Save when from name and reply-to are unchanged', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [{ id: 1, email: 'tauren@brandbot.com', confirmed: true }],
          },
        },
        { mergeDefaults: true }
      );

      renderComponent();
      await flushPromises();

      await waitFor(() => {
        expect(screen.getByText('Default Sending Profile')).toBeInTheDocument();
      });

      const defaultSendingForm = screen
        .getByText('Default From Name')
        .closest('form');
      const saveBtn = within(defaultSendingForm).getByRole('button', {
        name: /^Save$/i,
      });

      expect(saveBtn).toBeDisabled();
    });

    it.each([
      ['From Name', ' X'],
      ['Reply-To', 'edited-reply@example.com'],
    ])(
      'enables Save after %s is changed',
      async (placeholder, appendedOrNewValue) => {
        setupIntegrationsAuthAxiosGet(
          {
            'accounts/account-email-metadata': accountEmailsMetadataResponse,
            'verified-emails': {
              emails: [
                { id: 1, email: 'tauren@brandbot.com', confirmed: true },
              ],
            },
          },
          { mergeDefaults: true }
        );

        renderComponent();
        await flushPromises();

        await waitFor(() => {
          expect(
            screen.getByText('Default Sending Profile')
          ).toBeInTheDocument();
        });

        const defaultSendingForm = screen
          .getByText('Default From Name')
          .closest('form');

        const inputEl = await waitFor(() => {
          const el =
            defaultSendingForm.querySelector(
              `xpl-input input[placeholder="${placeholder}"]`
            ) ||
            defaultSendingForm.querySelector(
              `input[placeholder="${placeholder}"]`
            );
          expect(el).toBeTruthy();
          return el;
        });

        const nextValue =
          placeholder === 'From Name'
            ? `${accountEmailsMetadataResponse.account_emails_metadata.from_name}${appendedOrNewValue}`
            : appendedOrNewValue;

        await fireEvent.update(inputEl, nextValue);
        await flushPromises();

        await waitFor(() => {
          const form = screen.getByText('Default From Name').closest('form');
          expect(
            within(form).getByRole('button', { name: /^Save$/i })
          ).not.toBeDisabled();
        });
      }
    );
  });

  describe('verified emails: fetch, helpers, set default, remove, and resend', () => {
    beforeEach(() => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
        },
        { mergeDefaults: true }
      );
    });

    it('calls getVerifiedEmails with includeUnconfirmed (true) on load', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('verified-emails', {
        params: { include_unconfirmed: true },
      });
    });

    it('shows one Set as default control when another row is the current default', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': {
            account_emails_metadata: {
              ...accountEmailsMetadataResponse.account_emails_metadata,
              from_address: { id: 1, email: 'tauren@brandbot.com' },
            },
          },
          'verified-emails': {
            emails: [
              { id: 1, email: 'tauren@brandbot.com', confirmed: true },
              { id: 2, email: 'other@x.com', confirmed: true },
            ],
          },
        },
        { mergeDefaults: true }
      );

      renderComponent();
      await flushPromises();

      await waitFor(() => {
        expect(screen.getByText('tauren@brandbot.com')).toBeInTheDocument();
      });
      expect(screen.getByText('other@x.com')).toBeInTheDocument();
      await waitFor(() => {
        expect(
          screen.getAllByRole('button', { name: /Set as default/i })
        ).toHaveLength(1);
      });
    });

    it('getTooltipText explains unverified, BMS lock, or default action', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      expect(wrapper.vm.getTooltipText({ confirmed: false })).toContain(
        'unverified'
      );

      const mtOpts = createDefaultMocks({
        featureFlags: { disableDefaultEmailEdit: true },
        getters: { isMT: true },
      });
      const mtWrapper = shallowMount(EmailSettings, { ...mtOpts });
      await flushPromises();
      expect(
        mtWrapper.vm.getTooltipText({ confirmed: true, email: 'a@b.com' })
      ).toContain('BMS');

      expect(
        wrapper.vm.getTooltipText({ confirmed: true, email: 'a@b.com' })
      ).toContain('default from address');
    });

    it('setDefaultFromAddress updates from_address and persists via saveSettings', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [
              { id: 1, email: 'a@b.com', confirmed: true },
              { id: 2, email: 'b@b.com', confirmed: true },
            ],
          },
        },
        { mergeDefaults: true }
      );
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      const nextDefault = { id: 2, email: 'b@b.com', confirmed: true };
      wrapper.vm.setDefaultFromAddress(nextDefault);
      await flushPromises();

      expect(wrapper.vm.account_emails_metadata.from_address).toEqual(
        nextDefault
      );
      const meta = accountEmailsMetadataResponse.account_emails_metadata;
      expect(authAxios.put).toHaveBeenCalledWith(
        `accounts/account-email-metadata/${meta.id}`,
        expect.objectContaining({
          from_address_id: 2,
          from_name: meta.from_name,
          replyto_address: meta.replyto_address,
        })
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Settings saved.' },
      });
    });

    it('applyToItems calls authAxios.post after updating metadata', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/apply-emails': { message: 'Applied to items' },
      });

      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      wrapper.vm.account_emails_metadata = {
        ...accountEmailsMetadataResponse.account_emails_metadata,
        from_address: { id: 1, email: 'tauren@brandbot.com' },
      };
      wrapper.vm.$confirm = jest.fn().mockResolvedValue();

      await wrapper.vm.applyToItems();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/apply-emails');
    });

    it('removeVerifiedEmail calls delete API when user confirms', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [{ id: 9, email: 'del@x.com', confirmed: true }],
          },
        },
        { mergeDefaults: true }
      );
      setupIntegrationsAuthAxiosDelete(
        {
          'verified-emails/9': { message: 'Email removed.' },
        },
        { mergeDefaults: true }
      );
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      await wrapper.vm.removeVerifiedEmail({
        id: 9,
        email: 'del@x.com',
        confirmed: true,
      });
      await flushPromises();

      expect(authAxios.delete).toHaveBeenCalledWith('verified-emails/9');
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Email removed.' },
      });
      confirmSpy.mockRestore();
    });

    it('removeVerifiedEmail does not call delete API when user cancels', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': {
            emails: [{ id: 9, email: 'del@x.com', confirmed: true }],
          },
        },
        { mergeDefaults: true }
      );
      const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(false);
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      await wrapper.vm.removeVerifiedEmail({
        id: 9,
        email: 'del@x.com',
        confirmed: true,
      });
      await flushPromises();

      expect(authAxios.delete).not.toHaveBeenCalled();
      confirmSpy.mockRestore();
    });

    it('isUnverifiedEmail is true when confirmed is falsy, false when confirmed is true', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });

      expect(wrapper.vm.isUnverifiedEmail(null)).toBe(false);
      expect(wrapper.vm.isUnverifiedEmail({ confirmed: false })).toBe(true);
      expect(wrapper.vm.isUnverifiedEmail({ confirmed: 0 })).toBe(true);
      expect(wrapper.vm.isUnverifiedEmail({ confirmed: true })).toBe(false);
      expect(wrapper.vm.isUnverifiedEmail({ confirmed: 1 })).toBe(false);
    });

    it('emailVerficationHelpText copy differs for unverified vs verified rows', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });

      expect(
        wrapper.vm.emailVerficationHelpText({ confirmed: false })
      ).toContain('Unverified');
      expect(
        wrapper.vm.emailVerficationHelpText({ confirmed: true })
      ).toContain('Verified');
    });

    it('resendVerificationEmail calls API and shows success toast', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      setupIntegrationsAuthAxiosPost(
        {
          'verified-emails/42/resend': { message: 'Verification email sent.' },
        },
        { mergeDefaults: true }
      );
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      await wrapper.vm.resendVerificationEmail({
        id: 42,
        email: 'pending@x.com',
        confirmed: false,
      });
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('verified-emails/42/resend');
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Verification email sent.' },
      });
    });

    it('resendVerificationEmail shows error toast when API fails', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      jest.mocked(authAxios.post).mockRejectedValueOnce({
        message: 'Too many requests',
      });
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      await wrapper.vm.resendVerificationEmail({
        id: 1,
        email: 'a@b.com',
        confirmed: false,
      });
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: { message: 'Too many requests' },
      });
    });

    it('resendVerificationEmail returns early when email has no id', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      const postCallsBefore = authAxios.post.mock.calls.length;

      await wrapper.vm.resendVerificationEmail({
        email: 'orphan@x.com',
        confirmed: false,
      });
      await flushPromises();

      const postCallsAfter = authAxios.post.mock.calls.length;
      const newCalls = authAxios.post.mock.calls
        .slice(postCallsBefore)
        .filter((call) => call[0].includes('verified-emails'));
      expect(newCalls).toHaveLength(0);
    });

    it('createVerifiedEmails posts to verified-emails endpoint', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': accountEmailsMetadataResponse,
          'verified-emails': { emails: [] },
        },
        { mergeDefaults: true }
      );
      setupIntegrationsAuthAxiosPost(
        {
          'verified-emails': { message: 'Verification email sent.' },
        },
        { mergeDefaults: true }
      );

      const { createVerifiedEmails } = await import('@/api/email-identity.api');
      const result = await createVerifiedEmails({ email: 'new@example.com' });

      expect(authAxios.post).toHaveBeenCalledWith('verified-emails', {
        email: 'new@example.com',
      });
      expect(result).toEqual({ message: 'Verification email sent.' });
    });

    it('confirmVerifiedEmail posts to verified-emails/confirm endpoint', async () => {
      setupIntegrationsAuthAxiosPost(
        {
          'verified-emails/confirm': { message: 'Email confirmed.' },
        },
        { mergeDefaults: true }
      );

      const { confirmVerifiedEmail } = await import(
        '@/api/email-identity.api'
      );
      const result = await confirmVerifiedEmail({
        confirmation_code: 'abc123',
      });

      expect(authAxios.post).toHaveBeenCalledWith('verified-emails/confirm', {
        confirmation_code: 'abc123',
      });
      expect(result).toEqual({ message: 'Email confirmed.' });
    });
  });

  describe('normalizeEmailForMatch', () => {
    it('returns empty string for null, undefined, or empty input', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });

      expect(wrapper.vm.normalizeEmailForMatch(null)).toBe('');
      expect(wrapper.vm.normalizeEmailForMatch(undefined)).toBe('');
      expect(wrapper.vm.normalizeEmailForMatch('')).toBe('');
    });

    it('trims and lowercases string emails', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });

      expect(wrapper.vm.normalizeEmailForMatch('  Foo@BAR.com  ')).toBe(
        'foo@bar.com'
      );
    });

    it('reads .email from object-shaped values and normalizes', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });

      expect(wrapper.vm.normalizeEmailForMatch({ email: '  A@B.C  ' })).toBe(
        'a@b.c'
      );
    });
  });

  describe('matchMetadataFromAddressToVerifiedRow', () => {
    it('returns undefined when metadata or emails list is missing/empty', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [{ id: 1, email: 'a@b.com', confirmed: true }];

      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow(emails, null)
      ).toBeUndefined();
      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow([], {
          from_address: 'a@b.com',
        })
      ).toBeUndefined();
      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow(undefined, {
          from_address: 'a@b.com',
        })
      ).toBeUndefined();
    });

    it('matches metadata from_address string to verified row ignoring case', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [
        { id: 10, email: 'TAUREN@BrandBot.COM', confirmed: true },
        { id: 11, email: 'other@x.com', confirmed: true },
      ];
      const metadata = {
        from_address: 'tauren@brandbot.com',
      };

      const row = wrapper.vm.matchMetadataFromAddressToVerifiedRow(
        emails,
        metadata
      );
      expect(row).toEqual(emails[0]);
      expect(row.id).toBe(10);
    });

    it('matches when metadata uses object with different casing than list', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [{ id: 5, email: 'Hello@Example.COM', confirmed: true }];
      const metadata = {
        from_address: { id: 999, email: 'hello@example.com' },
      };

      const row = wrapper.vm.matchMetadataFromAddressToVerifiedRow(
        emails,
        metadata
      );
      expect(row.id).toBe(5);
      expect(row.email).toBe('Hello@Example.COM');
    });

    it('falls back to is_default when target email is not in list', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [
        { id: 1, email: 'a@b.com', confirmed: true, is_default: false },
        { id: 2, email: 'b@b.com', confirmed: true, is_default: true },
      ];

      const row = wrapper.vm.matchMetadataFromAddressToVerifiedRow(emails, {
        from_address: 'missing@x.com',
      });
      expect(row.id).toBe(2);
    });

    it('falls back to first confirmed then first row when no default and no match', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [
        { id: 1, email: 'a@b.com', confirmed: false },
        { id: 2, email: 'b@b.com', confirmed: true },
      ];

      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow(emails, {
          from_address: 'nomatch@x.com',
        })
      ).toEqual(emails[1]);

      const onlyUnconfirmed = [{ id: 9, email: 'u@x.com', confirmed: false }];
      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow(onlyUnconfirmed, {
          from_address: 'nomatch@x.com',
        })
      ).toEqual(onlyUnconfirmed[0]);
    });

    it('when from_address is empty uses default then confirmed then first', () => {
      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      const emails = [
        { id: 1, email: 'a@b.com', confirmed: false },
        { id: 2, email: 'b@b.com', confirmed: true },
      ];

      expect(
        wrapper.vm.matchMetadataFromAddressToVerifiedRow(emails, {
          from_address: '',
        })
      ).toEqual(emails[1]);
    });
  });

  describe('fetchVerifiedEmails resolves from_address for save payload', () => {
    it('sets from_address object with correct id when API string casing differs from verified list', async () => {
      setupIntegrationsAuthAxiosGet(
        {
          'accounts/account-email-metadata': {
            account_emails_metadata: {
              ...accountEmailsMetadataResponse.account_emails_metadata,
              from_address: 'tauren@brandbot.com',
            },
          },
          'verified-emails': {
            emails: [
              {
                id: 77,
                email: 'TAUREN@BRANDBOT.COM',
                confirmed: true,
                is_default: true,
              },
            ],
          },
        },
        { mergeDefaults: true }
      );

      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      expect(wrapper.vm.account_emails_metadata.from_address).toEqual({
        id: 77,
        email: 'TAUREN@BRANDBOT.COM',
        confirmed: true,
        is_default: true,
      });
    });
  });

  describe('footer settings', () => {
    it('persists footer address fields via updateAccount when Save is clicked', async () => {
      setupIntegrationsAuthAxiosPut({
        'accounts/1234': { message: 'Footer saved' },
      });
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

      const wrapper = shallowMount(EmailSettings, { ...mocksOpts });
      await flushPromises();

      await wrapper.setData({
        account: {
          id: 1234,
          address_1: '1717 K St NW',
          address_2: 'Suite 1100',
          city: 'Washington',
          state: 'DC',
          zip_code: '20006',
          country: 'US',
        },
        account_emails_metadata: {
          ...accountEmailsMetadataResponse.account_emails_metadata,
          name_footer: 'HQ Footer',
        },
      });

      const saveButtons = wrapper.findAllComponents({ name: 'ApolloButton' });
      expect(saveButtons.length).toBeGreaterThan(1);
      await saveButtons.at(saveButtons.length - 1).trigger('click');
      await flushPromises();

      expect(authAxios.put).toHaveBeenCalledWith('accounts/1234', {
        address_1: '1717 K St NW',
        address_2: 'Suite 1100',
        state: 'DC',
        city: 'Washington',
        zip_code: '20006',
        country: 'US',
        name_footer: 'HQ Footer',
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Footer saved' },
      });
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
        'refreshUser'
      );
    });
  });
});
