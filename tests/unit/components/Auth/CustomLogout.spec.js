import CustomLogout from '@/components/Auth/CustomLogout.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';

describe('CustomLogout.vue', () => {
  let mocksOpts;

  beforeAll(() => {
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should render correct contents', () => {
    const gifs = ['no-no-come-back.gif'];
    const wrapper = mount(CustomLogout, {
      ...mocksOpts,
      data() {
        return {
          gifs,
        };
      },
    });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: "You've been logged out successfully!",
    });
    expect(wrapper.find('[data-test-goodbye-gif] img').attributes('src')).toBe(
      '/static/gifs/no-no-come-back.gif'
    );
    expect(wrapper.find('[data-test-goodbye-gif] img').attributes('alt')).toBe(
      'Come Back Soon!'
    );
    expect(wrapper.find('[data-test-login-btn]').text()).toBe('Login');
  });
});
