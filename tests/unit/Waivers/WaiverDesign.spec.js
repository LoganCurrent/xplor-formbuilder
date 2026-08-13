import WaiverDesign from '@/components/Waivers/Waiver/WaiverDesign.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import waiver from 'tests/mock-data/waivers';

const props = {
  form: {
    id: '123',
    access: 'READ_ONLY',
    settings: waiver.settings,
    fields: waiver.fields,
  },
};

describe('WaiverDesign.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  it('Url editing is not permitted when the form is locked', async () => {
    const wrapper = mount(WaiverDesign, {
      ...mocksOpts,
      propsData: props,
    });
    // button click to edit the url for hosted form
    expect(
      getWrapperProps(wrapper.find('[data-test-waiver-design-edit]')).disabled
    ).toBe(true);

    expect(
      getWrapperProps(wrapper.find('[data-test-waiver-url-edit]'), 'disabled')
    ).toBe(true);
  });
});
