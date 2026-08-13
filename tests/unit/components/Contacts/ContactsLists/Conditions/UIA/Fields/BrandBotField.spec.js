import { shallowMount } from '@vue/test-utils';
import BrandBotField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/BrandBotField.vue';

const uuidsToComponents = {
  'e3d9c44d-a03c-4979-8a35-89c8003b2fb8': 'HomeLocationMT',
  '5005b33e-6ea6-45fc-affd-4b2f184efebf': 'AllTimeVisitsMT',
  '0567f82c-bd39-4850-b4f0-715fe8c8009d': 'HasAMembershipMT',
  '744156da-5aed-409d-a2cb-6436ae3a6e04': 'VisitsRemainingMT',
  '4d0702b6-53b4-4e51-ade3-dc9983c635ab': 'HasATagMT',
  'a59c23dc-9207-4690-887e-563af43188e8': 'NewProfileMT',
  'a037768c-a9cd-4250-abbe-062d27e1b78c': 'MTLastVisit',
  '928debf9-8856-41bf-8251-fbcb2776dd3c': 'StartsCreditPackageMT',
  '5898fb00-771c-44b8-b8f0-0a0f7da1fbc6': 'FirstVisitMT',
  '6696ed9d-bacc-445e-a8fa-0866201ad53f': 'NumberOfVisitsMT',
  'af56f4ee-3104-4e12-9ef4-00b0cda467cd': 'MembershipCancelledMT',
  '253360f9-ec87-4ee4-8067-1b3f75007acf': 'MembershipExpirationMT',
  '78b51a87-ca35-4132-8342-ae145b067fc3': 'FinishedACreditPackageMT',
  '37a361cc-ded7-48b6-9d70-1c4b7aa08284': 'MadeAPurchaseMT',
  '88d36c7a-5151-4e3d-9528-13007b0c5d4e': 'FutureReservationMT',
  'ce919016-7dd9-4c50-97d4-64fe6d03f9d2': 'CreditPackageExpirationMT',
  'e5c8a7af-e573-4d53-82a1-0c8f99bacfec': 'Birthday',
  'b48aa38b-6476-485e-b4f8-f2b1bce1c679': 'Gender',
  '9ebf3698-2407-4d70-97f1-afa09adddac9': 'InteractedWithEmail',
  'ac08df3e-b14a-4760-8068-54585cb19d9e': 'JoinedSignupForm',
  '2fad64a8-f2e4-47e7-9429-36b18877850a': 'Unsubscribed',
  'f511f8f8-cd8f-40af-bc86-99b1faef9a02': 'HasBrandbotTag',
  '18da4f54-1615-4766-b5ee-c2e7b7334a67': 'AssignedBrandBotTag',
  '5a03d4d7-648c-47a3-99a0-2b9b51b38886': 'PreferredLocation',
  'a848f0f6-29c9-4f85-a4d0-bc188f09670b': 'InSegment',
  '3992bfd3-9d39-4811-86d2-0e85675001d6': 'RepliedToSMSWithKeyword',
  '72a8d969-dc52-4131-a1a6-0feb2123a92f': 'FunnelStage',
  '989c7172-3159-4846-98a9-298393002583': 'GeneralEvent',
  '65f2cd79-db45-4005-bea3-eeca722d4bea': 'LandedLandingPage',
  '79256903-1854-41c5-8b40-f256ed2c5fb8': 'FinishedLandingPage',
  'c9187025-81e2-4475-b469-cdc054a156a6': 'AbandonnedLandingPage',
  '7302c598-ab99-4091-9090-69850d4dc50e': 'AnsweredAForm',
  '956e61a7-73be-4c41-9a7c-9b7958352b93': 'AnsweredWaiver',
  '15929b17-3492-4bc6-91c2-253f7022b3b5': 'UnsubscribedSMS',
};

const mockComponents = [];
Object.values(uuidsToComponents).forEach((name) => {
  mockComponents.push(name); // Collect component names for stubbing
  const path =
    name.endsWith('MT') || name.startsWith('MT') ? 'MarianaTek/' : '';
  var mockCondName = `@/components/Contacts/ContactLists/Conditions/${path}${name}.vue`;
  const mockCondition = {
    name,
    template: `<div :data-testid="${name}"></div>`,
  };
  jest.mock(mockCondName, () => mockCondition);
});

function factory(selectedConditionUuid, extraProps = {}) {
  return shallowMount(BrandBotField, {
    propsData: {
      editedRule: { foo: 'bar' },
      selectedCondition: { uuid: selectedConditionUuid },
      enrollment: { id: 1 },
      goalList: [{ id: 2 }],
      cancelProps: { cancel: true },
      ...extraProps,
    },
    stubs: mockComponents,
  });
}

describe('BrandBotField.vue', () => {
  Object.entries(uuidsToComponents).forEach(([uuid, component]) => {
    it(`renders ${component} when selectedCondition.uuid is ${uuid}`, () => {
      const wrapper = factory(uuid);
      expect(wrapper.findComponent({ name: `${component}` }).exists()).toBe(
        true
      );
      // Ensure only one child is rendered
      Object.values(uuidsToComponents).forEach((otherComponent) => {
        if (otherComponent !== component) {
          expect(
            wrapper.findComponent({ name: `${otherComponent}` }).exists()
          ).toBe(false);
        }
      });
    });
  });

  it('passes props correctly to the rendered child', async () => {
    const uuid = 'e3d9c44d-a03c-4979-8a35-89c8003b2fb8'; // HomeLocationMT
    const props = {
      editedRule: { foo: 'baz' },
      selectedCondition: { uuid },
      enrollment: { id: 5 },
      goalList: [{ id: 6 }],
      cancelProps: { cancel: false },
    };

    const stubs = {
      HomeLocationMT: {
        name: 'HomeLocationMT',
        props: ['cancelProps', 'editedRule', 'condition'],
        template: `<div data-testid="HomeLocationMT">{{ cancelProps.cancel }}-{{ editedRule.foo }}-{{ condition.uuid }}</div>`,
      },
    };
    const wrapper = shallowMount(BrandBotField, {
      propsData: props,
      stubs,
      global: {
        stubs,
      },
    });
    expect(wrapper.find('[data-testid="HomeLocationMT"]').text()).toContain(
      'false-baz-e3d9c44d-a03c-4979-8a35-89c8003b2fb8'
    );
  });
});
