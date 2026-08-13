import { markRaw } from 'vue';
import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import AddContactModal from '@/components/Campaigns/Campaign/AddContactModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

describe('AddContactModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*': { campaign: { id: 123 } },
      'contacts/lists/': { contact_lists: [{ id: 1, name: 'Test List' }] },
    });
    setupIntegrationsAuthAxiosPost({
      'campaigns/upload-contacts': { message: 'CSV Uploaded Successfully' },
      'campaigns/manual-enroll': { message: 'Contact Added Successfully' },
    });

    mocksOpts = createDefaultMocks();
    wrapper = shallowMount(AddContactModal, {
      props: { uuid: 'test-uuid' },
      global: mocksOpts.global,
    });

    await flushPromises();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches campaign and contact lists on mount', async () => {
    expect(authAxios.get).toHaveBeenCalledWith('campaigns/test-uuid', expect.any(Object));
    expect(wrapper.vm.campaign.id).toBe(123);

    expect(authAxios.get).toHaveBeenCalledWith(
      'contacts/lists/',
      expect.objectContaining({
        params: expect.any(Object),
      })
    );
    expect(wrapper.vm.contact_lists.length).toBe(1);
    expect(wrapper.vm.contact_lists[0].name).toBe('Test List');
  });

  it('handles adding a single contact successfully', async () => {
    wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        mobile_phone: '1234567890',
        set_joined_at: false,
      },
    });

    await wrapper.vm.onSubmit();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/manual-enroll', {
      campaign_id: 123,
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      mobile_phone: '1234567890',
      joined_at: null,
    });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contact Added Successfully',
    });
    expect(wrapper.vm.one_off.email).toBe('');
    expect(wrapper.vm.one_off.first_name).toBe('');
    expect(wrapper.vm.one_off.last_name).toBe('');
    expect(wrapper.vm.one_off.mobile_phone).toBe('');
  });

  it('handles adding a single contact error', async () => {
    const error = {
      response: {
        data: {
          message: 'API Error',
        },
      },
    };
    authAxios.post.mockRejectedValueOnce(error);

    wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        mobile_phone: '1234567890',
      },
    });

    await wrapper.vm.onSubmit();
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });

  it('handles adding a single contact with backdate successfully', async () => {
    wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        mobile_phone: '1234567890',
        set_joined_at: true,
        joined_at: '2025-03-16T00:00:00.000Z',
      },
    });

    await wrapper.vm.onSubmit();
    await flushPromises();

    const parsed = new Date('2025-03-16T00:00:00.000Z');
    const now = new Date();
    const expectedDate = new Date(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    );
    const expectedISO = expectedDate.toISOString();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/manual-enroll', {
      campaign_id: 123,
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      mobile_phone: '1234567890',
      joined_at: expectedISO,
    });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contact Added Successfully',
    });
    expect(wrapper.vm.one_off.email).toBe('');
    expect(wrapper.vm.one_off.first_name).toBe('');
    expect(wrapper.vm.one_off.last_name).toBe('');
    expect(wrapper.vm.one_off.mobile_phone).toBe('');
    expect(wrapper.vm.one_off.set_joined_at).toBe(false);
    expect(wrapper.vm.one_off.joined_at).toBe('');
  });

  it('disables future dates in date picker', () => {
    const pickerOptions = wrapper.vm.pickerOptions;
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);
    expect(pickerOptions.disabledDate(futureDate)).toBe(true);
  });

  it('handles uploading a CSV successfully', async () => {
    wrapper.vm.file = markRaw(
      new File(['name,email'], 'test.csv', { type: 'text/csv' })
    );
    wrapper.vm.check = true;

    await wrapper.vm.onSubmit();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns/upload-contacts',
      expect.any(FormData)
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'CSV Uploaded Successfully',
    });
    expect(wrapper.vm.file).toBeNull();
    expect(wrapper.vm.check).toBe(false);
    expect(
      wrapper.find('[data-testid="add-contact-btn"]').attributes('disabled')
    ).toBe('true');
  });

  it('handles CSV upload error', async () => {
    const error = {
      response: {
        data: {
          message: 'CSV Upload Failed',
        },
      },
    };
    authAxios.post.mockRejectedValueOnce(error);

    wrapper.vm.file = markRaw(
      new File(['name,email'], 'test.csv', { type: 'text/csv' })
    );
    wrapper.vm.check = true;

    await wrapper.vm.onSubmit();
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });

  describe('formatDate timezone handling', () => {
    it('preserves the selected date when given a date-only string', () => {
      const inputDate = '2026-01-23';
      const result = wrapper.vm.formatDate(inputDate);
      const resultDate = new Date(result);

      expect(resultDate.getFullYear()).toBe(2026);
      expect(resultDate.getMonth()).toBe(0);
      expect(resultDate.getDate()).toBe(23);
    });

    it('preserves the selected date when given an ISO datetime string', () => {
      const inputDate = '2026-01-23T00:00:00.000Z';
      const result = wrapper.vm.formatDate(inputDate);
      const resultDate = new Date(result);

      expect(resultDate.getFullYear()).toBe(2026);
      expect(resultDate.getMonth()).toBe(0);
      expect(resultDate.getDate()).toBe(23);
    });

    it('returns a valid ISO 8601 string', () => {
      const result = wrapper.vm.formatDate('2026-01-23');
      expect(result).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
    });
  });

  it('disables "Add Contact" button when inputs are invalid', async () => {
    expect(
      wrapper.find('[data-testid="add-contact-btn"]').attributes('disabled')
    ).toBe('true');

    wrapper.setData({ one_off: { email: 'test@example.com' } });
    await nextTick();

    expect(
      wrapper.find('[data-testid="add-contact-btn"]').attributes('disabled')
    ).toBe('false');

    wrapper.setData({ one_off: { email: '' } });
    wrapper.setData({ file: {} });
    await nextTick();

    expect(
      wrapper.find('[data-testid="add-contact-btn"]').attributes('disabled')
    ).toBe('true');

    wrapper.setData({ check: true });
    await nextTick();

    expect(
      wrapper.find('[data-testid="add-contact-btn"]').attributes('disabled')
    ).toBe('false');
  });
});
