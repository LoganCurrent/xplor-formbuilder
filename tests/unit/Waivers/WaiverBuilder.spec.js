import { mount } from '@vue/test-utils';
import WaiverBuilder from '@/components/Waivers/Waiver/WaiverBuilder.vue';
import waiver from 'tests/mock-data/waivers';
import { updateForm } from '@/api';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  updateForm: jest
    .fn()
    .mockReturnValue(Promise.resolve({ message: 'Updated' })),
}));

describe('WaiverBuilder.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: {
        editableWaiverHeaders: true,
      },
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('Modifications are disabled when the waiver is read only', async () => {
    const props = {
      form: {
        id: '123',
        access: 'READ_ONLY',
        settings: waiver.settings,
        fields: waiver.fields,
      },
    };

    const wrapper = mount(WaiverBuilder, {
      ...mocksOpts,
      propsData: props,
    });
    // modifications are disabled when the form is locked / read_onlt
    [
      'data-test-address-include-switch',
      'data-test-add-custom-question-button',
      'data-test-call-to-action-color-picker',
      'data-test-call-to-action-save',
    ].forEach((testLabel) => {
      const element = wrapper.find(`[${testLabel}]`);
      expect(getWrapperProps(element).disabled).toBeTruthy();
    });
  });

  describe('Editable Waiver Header', () => {
    it('shows pencil icon when not editing and form is not disabled', () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: waiver.settings,
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      const pencilIcon = wrapper.find('[data-testid="waiver-label-pencil"]');
      expect(pencilIcon.exists()).toBe(true);
    });

    it('hides pencil icon when form is read-only', () => {
      const props = {
        form: {
          id: '123',
          access: 'READ_ONLY',
          settings: waiver.settings,
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      const pencilIcon = wrapper.find('[data-testid="waiver-label-pencil"]');
      expect(pencilIcon.exists()).toBe(false);
    });

    it('starts editing when pencil icon is clicked', async () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: {
            ...waiver.settings,
            liability_waiver_title: 'Original Title',
          },
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      const pencilIcon = wrapper.find('[data-testid="waiver-label-pencil"]');
      await pencilIcon.trigger('click');

      expect(wrapper.vm.editingLabel).toBe(true);
      expect(wrapper.vm.originalLabel).toBe('Original Title');
    });

    it('shows character count when editing', async () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: {
            ...waiver.settings,
            liability_waiver_title: 'Test Title',
          },
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      const pencilIcon = wrapper.find('[data-testid="waiver-label-pencil"]');
      await pencilIcon.trigger('click');
      await nextTick();

      const characterCount = wrapper.find('.character-count');
      expect(characterCount.exists()).toBe(true);
      expect(characterCount.text()).toBe('10/150');
    });

    it('saves waiver title on blur', async () => {
      updateForm.mockResolvedValue({ message: 'Updated' });
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: { ...waiver.settings, liability_waiver_title: 'Original' },
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      await wrapper.vm.startEditingWaiverHeader();
      await nextTick();

      const editableSpan = wrapper.find('[data-test-liability-waiver]');
      editableSpan.element.textContent = 'New Title';

      await editableSpan.trigger('blur');
      await nextTick();

      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(updateForm).toHaveBeenCalledWith('123', {
        settings: expect.objectContaining({
          liability_waiver_title: 'New Title',
        }),
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Updated' },
      });
    });

    it('cancels editing on Escape key', async () => {
      const props = {
        form: {
          id: '123',
          access: 'STANDARD',
          settings: { ...waiver.settings, liability_waiver_title: 'Original' },
          fields: waiver.fields,
          deleted_at: null,
        },
      };

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: props,
      });

      await wrapper.vm.startEditingWaiverHeader();
      await nextTick();

      const editableSpan = wrapper.find('[data-test-liability-waiver]');
      editableSpan.element.textContent = 'Changed Text';

      await editableSpan.trigger('keydown', { key: 'Escape' });
      await nextTick();

      expect(wrapper.vm.editingLabel).toBe(false);
      expect(wrapper.vm.waiverTitle).toBe('Original');
      expect(updateForm).not.toHaveBeenCalled();
    });
  });

  // Regression: XPL-1305 — new waivers were missing the Birthday standard
  // question because WaiverBuilder did not backfill missing standard fields
  // (unlike FormBuilder, which calls fixMissingFields). A newly created
  // waiver whose persisted `fields` lack `birthday` must still expose it.
  describe('Missing standard field backfill (XPL-1305)', () => {
    const buildFormWithoutBirthday = () => ({
      id: '123',
      access: 'STANDARD',
      settings: { ...waiver.settings, sync: { ...waiver.settings.sync } },
      fields: waiver.fields
        .filter((field) => field.id !== 'birthday')
        .map((field) => ({ ...field })),
      deleted_at: null,
    });

    it('adds the Birthday field when it is absent from the waiver fields', async () => {
      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: { form: buildFormWithoutBirthday() },
      });

      await nextTick();

      const birthday = wrapper.vm.fields.find((f) => f.id === 'birthday');
      expect(birthday).toBeDefined();
      expect(birthday.label).toBe('Birthday');
      expect(birthday.type).toBe('birthday');
    });

    it('does not duplicate the Birthday field when it already exists', async () => {
      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: {
          form: {
            id: '123',
            access: 'STANDARD',
            settings: { ...waiver.settings, sync: { ...waiver.settings.sync } },
            fields: waiver.fields.map((field) => ({ ...field })),
            deleted_at: null,
          },
        },
      });

      await nextTick();

      const birthdayFields = wrapper.vm.fields.filter(
        (f) => f.id === 'birthday'
      );
      expect(birthdayFields).toHaveLength(1);
    });

    it('persists the backfilled fields for an editable waiver', async () => {
      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: { form: buildFormWithoutBirthday() },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(wrapper.vm.fields.some((f) => f.id === 'birthday')).toBe(true);
      expect(updateForm).toHaveBeenCalledWith(
        '123',
        expect.objectContaining({
          fields: expect.arrayContaining([
            expect.objectContaining({ id: 'birthday' }),
          ]),
        })
      );
    });

    it('backfills in memory but does not persist for a read-only waiver', async () => {
      const form = buildFormWithoutBirthday();
      form.access = 'READ_ONLY';

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: { form },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(wrapper.vm.fields.some((f) => f.id === 'birthday')).toBe(true);
      expect(updateForm).not.toHaveBeenCalled();
    });

    it('backfills in memory but does not persist for a deleted waiver', async () => {
      const form = buildFormWithoutBirthday();
      form.deleted_at = '2025-01-30T08:14:24.894Z';

      const wrapper = mount(WaiverBuilder, {
        ...mocksOpts,
        propsData: { form },
      });

      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(wrapper.vm.fields.some((f) => f.id === 'birthday')).toBe(true);
      expect(updateForm).not.toHaveBeenCalled();
    });
  });
});
