import { mount } from '@vue/test-utils';
import AddSegmentGroupForm from '@/components/Dashboard/SegmentGroups/AddSegmentGroupForm.vue';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  newListGroup: jest.fn(),
}));
describe('AddSegmentGroupForm.vue', () => {
  let wrapper;
  let mocksOpts;
  const fetchListGroupsMock = jest.fn();
  const mockProps = {
    fetchListGroups: fetchListGroupsMock,
    showAddSegmentGroupForm: true,
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    wrapper = mount(AddSegmentGroupForm, {
      props: mockProps,
      ...mocksOpts,
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders properly from default state', () => {
    expect(wrapper.find('xpl-input').attributes('label')).toBe(
      'Create segment group'
    );
    expect(wrapper.find('button').exists()).toBe(true);
    expect(wrapper.find('button').text()).toBe('Save');

    expect(wrapper.find('button').element.disabled).toBe(true);
  });

  it('enables save button when input has value', async () => {
    expect(wrapper.find('button').element.disabled).toBe(true);

    wrapper.setData({ query: 'Test Group' });
    await nextTick();

    expect(wrapper.find('button').element.disabled).toBe(false);
  });

  it('calls newListGroup API and emits event on successful save', async () => {
    api.newListGroup.mockResolvedValue({
      message: 'Group created successfully',
    });

    wrapper.setData({ query: 'Test Group' });
    await nextTick();

    await wrapper.find('button').trigger('click');

    expect(api.newListGroup).toHaveBeenCalledWith({ name: 'Test Group' });

    await nextTick();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Group created successfully',
    });

    expect(fetchListGroupsMock).toHaveBeenCalled();

    expect(wrapper.emitted().closeAddSegmentGroupForm).toBeTruthy();
  });

  it('shows error toast when API call fails', async () => {
    const error = {
      response: {
        data: {
          message: 'Failed to create group',
        },
      },
    };
    api.newListGroup.mockRejectedValue(error);

    wrapper.setData({ query: 'Test Group' });
    await nextTick();

    await wrapper.find('button').trigger('click');

    await nextTick();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });

    expect(fetchListGroupsMock).not.toHaveBeenCalled();

    expect(wrapper.emitted().closeAddSegmentGroupForm).toBeFalsy();
  });
});
