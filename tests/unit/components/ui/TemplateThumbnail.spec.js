import { mount } from '@vue/test-utils';
import TemplateThumbnail from '@/components/ui/TemplateThumbnail.vue';

describe('TemplateThumbnail.vue', () => {
  const factory = (props = {}) =>
    mount(TemplateThumbnail, {
      props,
      global: { stubs: { ApolloIcon: true } },
    });

  it('renders the preview image as a background when src is provided', () => {
    const wrapper = factory({ src: 'https://example.com/preview.jpg' });

    expect(wrapper.attributes('style')).toContain(
      'url(https://example.com/preview.jpg)'
    );
    expect(wrapper.find('.template-thumbnail__placeholder').exists()).toBe(
      false
    );
  });

  it('shows the placeholder when src is missing', () => {
    const wrapper = factory({ src: null });
    const placeholder = wrapper.find('.template-thumbnail__placeholder');

    expect(placeholder.exists()).toBe(true);
    expect(placeholder.text()).toContain('Preview generating');
    expect(wrapper.attributes('style') || '').not.toContain('url(');
  });
});
