import { mount } from '@vue/test-utils';
import FormEmbed from '@/components/Forms/Form/FormEmbed.vue';
import { HqSyncMgmt } from '@/api';
import forms from 'tests/mock-data/forms';
import flushPromises from 'flush-promises';
import axios from 'axios';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');

describe('FormEmbed.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderComponent = ({ propsData, isHQ = false } = {}) => {
    mocksOpts = createDefaultMocks({
      getters: {
        isHQ,
      },
    });

    return mount(FormEmbed, {
      ...mocksOpts,
      propsData,
    });
  };

  it('Renders properly from default state', async () => {
    axios.get = jest.fn().mockResolvedValue({
      data: {
        terms_of_service_url: 'https://example.com/terms',
        privacy_policy_url: 'https://example.com/privacy',
      },
    });

    const wrapper = renderComponent({
      propsData: {
        form: forms.mt_one_click,
      },
    });
    await flushPromises();
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Form Embed Code'
    );
    expect(wrapper.find('[data-test-text-preview]').exists()).toBe(true);
    expect(wrapper.find('[data-test-copy-button]').text()).toBe('Copy Code');
    expect(wrapper.find('#bb_submit').text()).toBe('Submit');
    expect(wrapper.find('[data-test-preview-header]').text()).toBe('Preview');
    expect(wrapper.findAll('label').at(0).text()).toBe('First Name');
    expect(wrapper.find('input[placeholder="First Name"]').exists()).toBe(true);
    expect(wrapper.findAll('label').at(1).text()).toBe('Last Name');
    expect(wrapper.find('input[placeholder="Last Name"]').exists()).toBe(true);
    expect(wrapper.findAll('label').at(2).text()).toBe('Email Address');
    expect(wrapper.find('input[placeholder="Email Address"]').exists()).toBe(
      true
    );
    expect(wrapper.findAll('label').at(3).text()).toBe('Phone Number');
    expect(wrapper.find('input[placeholder="Phone Number"]').exists()).toBe(
      true
    );
    expect(wrapper.findAll('label').at(4).text()).toBe('Address 1');
    expect(wrapper.findAll('label').at(8).text()).toBe('Zipcode / Postal Code');
    expect(wrapper.findAll('label').at(9).text()).toBe('Country');
    expect(
      wrapper
        .find(
          'input[value="By selecting this option, you agree to receive marketing communications via sms" ]'
        )
        .exists()
    ).toBe(true);
    expect(wrapper.findAll('label').at(10).text()).toBe('Birthday');
    expect(
      wrapper
        .find(
          'input[value="By selecting this option, you agree to receive marketing communications via email"]'
        )
        .exists()
    ).toBe(true);
    expect(wrapper.findAll('label').at(11).text()).toBe('Day');
    expect(wrapper.find('input[id="bb_mt_terms_and_service"]').exists()).toBe(
      true
    );
  });

  it('Selects the first synced child by default when the form is HQ', async () => {
    HqSyncMgmt.childAccounts = jest.fn().mockResolvedValue({
      accounts: {
        data: [
          {
            account_name: 'A child account',
            form_uuid: 'childformuuid',
          },
        ],
      },
    });
    const wrapper = renderComponent({
      propsData: {
        form: forms.hq,
      },
      isHQ: true,
    });

    await flushPromises();
    const form = wrapper.find('#form-embed-content form');
    expect(form.attributes('name')).toBe('childformuuid');
  });

  describe('Archived form handling', () => {
    it('Shows archived alert message when form is archived', async () => {
      const archivedForm = {
        ...forms.mt_one_click,
        deleted_at: '2024-01-15T10:00:00.000Z',
      };

      const wrapper = renderComponent({
        propsData: {
          form: archivedForm,
        },
      });

      await flushPromises();

      const alert = wrapper.find('.custom-alert');
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain(
        "This form can't be embedded because it's archived."
      );
      expect(alert.text()).toContain('Unarchive the form to enable embedding.');
    });

    it('Does not render embed content when form is archived', async () => {
      const archivedForm = {
        ...forms.mt_one_click,
        deleted_at: '2024-01-15T10:00:00.000Z',
      };

      const wrapper = renderComponent({
        propsData: {
          form: archivedForm,
        },
      });

      await flushPromises();

      expect(wrapper.find('#form-embed-content').exists()).toBe(false);
      expect(wrapper.find('[data-test-text-preview]').exists()).toBe(false);
      expect(wrapper.find('[data-test-copy-button]').exists()).toBe(false);
    });

    it('Sets embedLoading to false immediately when form is archived', async () => {
      const archivedForm = {
        ...forms.mt_one_click,
        deleted_at: '2024-01-15T10:00:00.000Z',
      };

      const wrapper = renderComponent({
        propsData: {
          form: archivedForm,
        },
      });

      await flushPromises();

      expect(wrapper.vm.embedLoading).toBe(false);
    });

    it('Does not show UUID error alert when form is archived', async () => {
      const archivedForm = {
        ...forms.mt_one_click,
        deleted_at: '2024-01-15T10:00:00.000Z',
      };

      const wrapper = renderComponent({
        propsData: {
          form: archivedForm,
        },
      });

      await flushPromises();

      const alerts = wrapper.findAll('.custom-alert');
      expect(alerts.length).toBe(1);
      expect(alerts.at(0).text()).toContain(
        "can't be embedded because it's archived"
      );
      expect(alerts.at(0).text()).not.toContain(
        'Unable to get default form UUID'
      );
    });

    it('Shows embed content when form is not archived', async () => {
      axios.get = jest.fn().mockResolvedValue({
        data: {
          terms_of_service_url: 'https://example.com/terms',
          privacy_policy_url: 'https://example.com/privacy',
        },
      });

      const wrapper = renderComponent({
        propsData: {
          form: forms.mt_one_click,
        },
      });

      await flushPromises();

      expect(wrapper.find('#form-embed-content').exists()).toBe(true);
      expect(wrapper.find('[data-test-text-preview]').exists()).toBe(true);
      expect(wrapper.find('[data-test-copy-button]').exists()).toBe(true);
    });
  });
});
