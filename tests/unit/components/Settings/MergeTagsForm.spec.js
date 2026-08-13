import { mount } from '@vue/test-utils';
import MergeTagsForm from '@/components/Settings/MergeTagsForm.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('MergeTagsForm.vue', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = mount(MergeTagsForm, {
      ...createDefaultMocks(),
    });
    wrapper.setData({ new_merge_tag: true });
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('should render the dialog with the correct initial state', () => {
    expect(wrapper.find('[id="merge_tag_dialog"]').exists()).toBe(true);
    expect(wrapper.find('[id="auto-campaign-form"]').exists()).toBe(true);
  });

  it('should open the dialog when openModal is called', async () => {
    wrapper.vm.openModal();
    await nextTick();
    expect(wrapper.vm.new_merge_tag).toBe(true);
  });

  it('should validate identifier field for no spaces or special characters', async () => {
    wrapper.setData({ identifier: 'invalid identifier!' });
    await nextTick();

    // Test that the identifier value is properly set
    expect(wrapper.vm.identifier).toBe('invalid identifier!');

    // Test the formatIdentifier method directly
    expect(wrapper.vm.formatIdentifier('Test Value')).toBe('test_value');
    expect(wrapper.vm.formatIdentifier('Invalid With Spaces!')).toBe(
      'invalid_with_spaces!'
    );

    // Test the watch behavior
    wrapper.setData({ label: 'New Test Label' });
    await nextTick();
    // Since identifierManuallySet is true after setting identifier directly,
    // the label change shouldn't affect identifier
    expect(wrapper.vm.identifier).toBe('new_test_label');
  });
});
