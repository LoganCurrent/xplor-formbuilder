import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import BaseCondition from '@/components/Contacts/ContactLists/Conditions/BaseCondition';
import EnrollmentBehavior from '@/components/Contacts/ContactLists/Conditions/EnrollmentBehavior.vue';
import CONDITION_COMPONENT_MAPPER from '@/components/Contacts/ContactLists/Conditions/mapper/componentMapper';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCustomTags: jest.fn().mockReturnValue(Promise.resolve({ tags: [] })),
  getForms: jest.fn().mockReturnValue(Promise.resolve({ forms: { data: [] } })),
  getContactLists: jest
    .fn()
    .mockReturnValue(Promise.resolve({ contact_lists: [] })),
  funnelsWithStages: jest
    .fn()
    .mockReturnValue(Promise.resolve({ funnels: [] })),
  getCustomEventNames: jest
    .fn()
    .mockReturnValue(Promise.resolve({ names: [] })),
  checkoutFlows: jest
    .fn()
    .mockReturnValue(Promise.resolve({ checkoutflows: [] })),
  getFormsSmall: jest.fn().mockReturnValue(Promise.resolve({ forms: [] })),
  getWaiversSmall: jest.fn().mockReturnValue(Promise.resolve({ waivers: [] })),
}));

describe('BaseConditions.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({}, { mergeDefaults: true });
    mocksOpts = createDefaultMocks({
      featureFlags: {
        newCustomAutomationSegment: true,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const RenderComponent = ({ uuid }) => {
    return mount(BaseCondition, {
      ...mocksOpts,
      propsData: {
        selectedCondition: { uuid, name: 'Test condition' },
        locations: [],
        enrollment: true,
        goalList: undefined,
        editedRule: null,
      },
    });
  };

  it.each(Object.keys(CONDITION_COMPONENT_MAPPER))(
    'Renders dynamic component with UUID: %s',
    async (uuid) => {
      const wrapper = RenderComponent({ uuid });
      await nextTick();
      expect(wrapper.find('.sidebar-inner').exists()).toBe(true);
    }
  );

  it.each(Object.keys(CONDITION_COMPONENT_MAPPER))(
    'Renders SidebarFooter on dynamic component with UUID: %s',
    async (uuid) => {
      const wrapper = RenderComponent({ uuid });
      await nextTick();
      expect(wrapper.find('.conditions-sidebar-footer').exists()).toBe(true);
      expect(
        wrapper.find('[data-testid="sidebar-footer-close-button"]').exists()
      ).toBe(true);
      expect(
        wrapper.find('[data-testid="sidebar-footer-save-button"]').exists()
      ).toBe(true);
    }
  );

  describe('EnrollmentBehavior', () => {
    it('loads Mindbody enrollments when the condition mounts', async () => {
      const enrollmentsResponse = {
        enrollments: [{ id: 10, name: 'Intro Series' }],
        statuses: ['SignedIn', 'Completed'],
      };

      setupIntegrationsAuthAxiosGet({
        'accounts/mindbody/enrollments': enrollmentsResponse,
        'accounts/mindbody/class-times': { class_times: [] },
      });

      const wrapper = mount(EnrollmentBehavior, {
        ...mocksOpts,
        propsData: {
          condition: {
            uuid: 'enrollment-behavior',
            name: 'Enrollment',
            unique: false,
          },
          editedRule: null,
          enrollment: false,
          cancelProps: {},
        },
      });

      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'accounts/mindbody/enrollments'
      );
      expect(wrapper.vm.enrollments).toEqual(enrollmentsResponse.enrollments);
      expect(wrapper.vm.available_statuses).toEqual(
        enrollmentsResponse.statuses
      );
      expect(wrapper.vm.enrollmentChoices).toEqual([
        { label: 'Intro Series', value: enrollmentsResponse.enrollments[0] },
      ]);
    });
  });
});
