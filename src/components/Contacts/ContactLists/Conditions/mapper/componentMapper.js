import CreatedMindbodyProfile from '../CreatedMindbodyProfile.vue';
import MadeAPurchase from '../MadeAPurchase.vue';
import FirstPurchase from '../FirstPurchase.vue';
import ActivatedPurchase from '../ActivatedPurchase.vue';
import FirstVisit from '../FirstVisit.vue';
import ClassVisitBehavior from '../ClassVisitBehavior.vue';
import AppointmentBehavior from '../AppointmentBehavior.vue';
import LastVisit from '../LastVisit.vue';
import NumberVisits from '../NumberVisits.vue';
import MilestoneVisits from '../MilestoneVisits.vue';
import IsAMember from '../IsAMember.vue';
import HasMindbodyIndex from '../HasMindbodyIndex.vue';
import Birthday from '../Birthday.vue';
import Gender from '../Gender.vue';
import AssignedMindbodyIndex from '../AssignedMindbodyIndex.vue';
import IsAProspect from '../IsAProspect.vue';
import BecameAProspect from '../BecameAProspect.vue';
import BecameAMember from '../BecameAMember.vue';
import TerminatedMembership from '../TerminatedMembership.vue';
import OutOfTowners from '../OutOfTowners.vue';
import InteractedWithEmail from '../InteractedWithEmail.vue';
import JoinedSignupForm from '../JoinedSignupForm.vue';
import AnsweredAForm from '../AnsweredAForm.vue';
import AnsweredWaiver from '../AnsweredWaiver.vue';
import Unsubscribed from '../Unsubscribed.vue';
import HasBrandbotTag from '../HasBrandbotTag.vue';
import AssignedBrandBotTag from '../AssignedBrandBotTag.vue';
import PreferredLocation from '../PreferredLocation.vue';
import FutureReservation from '../FutureReservation.vue';
import InSegment from '../InSegment.vue';
import RepliedToSMSWithKeyword from '../RepliedToSMSWithKeyword.vue';
import FunnelStage from '../FunnelStage.vue';
import ActiveClassPackage from '../ActiveClassPackage.vue';
import ClassPackageExpired from '../ClassPackageExpired.vue';
import FinishedClassPackage from '../FinishedClassPackage.vue';
import PikeNumberOfVisits from '../Pike13/NumberOfVisits.vue';
import PikeFutureReservation from '../Pike13/PikeFutureReservation.vue';
import PlanEnded from '../Pike13/PlanEnded.vue';
import HasAPlan from '../Pike13/HasAPlan.vue';
import PikeLastVisit from '../Pike13/PikeLastVisit.vue';
import PikeFirstVisit from '../Pike13/PikeFirstVisit.vue';
import StartsAPlan from '../Pike13/StartsAPlan.vue';
import Pike13CreatedProfile from '../Pike13/Pike13CreatedProfile.vue';
import CancelledAPlan from '../Pike13/CancelledAPlan.vue';
import Purchase from '../Pike13/Purchase.vue';
import PikeIsAMember from '../Pike13/PikeIsAMember.vue';
import ATCartAbandonment from '../Pike13/ATCartAbandonment.vue';
import PikeHasPaymentOnFile from '../Pike13/PikeHasPaymentOnFile.vue';
import PikeVisitBehavior from '../Pike13/PikeVisitBehavior.vue';
import PikeCustomFields from '../Pike13/PikeCustomFields.vue';
import IsStaffMember from '../Pike13/IsStaffMember.vue';
import PikeIsAGuardian from '../Pike13/PikeIsAGuardian.vue';
import PikeHasAccountCredit from '../Pike13/PikeHasAccountCredit.vue';
import NewInvoice from '../Pike13/NewInvoice.vue';
import PurchasedAService from '../PurchasedAService.vue';
import PurchasedRetail from '../PurchasedRetail.vue';
import GeneralEvent from '../GeneralEvent.vue';
import LandedLandingPage from '../LandedLandingPage.vue';
import FinishedLandingPage from '../FinishedLandingPage.vue';
import AbandonnedLandingPage from '../AbandonnedLandingPage.vue';
import UnsubscribedSMS from '../UnsubscribedSMS.vue';
import HomeLocationMT from '../MarianaTek/HomeLocationMT.vue';
import AllTimeVisitsMT from '../MarianaTek/AllTimeVisitsMT.vue';
import HasAMembershipMT from '../MarianaTek/HasAMembershipMT.vue';
import VisitsRemainingMT from '../MarianaTek/VisitsRemainingMT.vue';
import HasATagMT from '../MarianaTek/HasATagMT.vue';
import NewProfileMT from '../MarianaTek/NewProfileMT.vue';
import MTLastVisit from '../MarianaTek/MTLastVisit.vue';
import StartsCreditPackageMT from '../MarianaTek/StartsCreditPackageMT.vue';
import FirstVisitMT from '../MarianaTek/FirstVisitMT.vue';
import NumberOfVisitsMT from '../MarianaTek/NumberOfVisitsMT.vue';
import MembershipCancelledMT from '../MarianaTek/MembershipCancelledMT.vue';
import MembershipExpirationMT from '../MarianaTek/MembershipExpirationMT.vue';
import FinishedACreditPackageMT from '../MarianaTek/FinishedACreditPackageMT.vue';
import MadeAPurchaseMT from '../MarianaTek/MadeAPurchaseMT.vue';
import FutureReservationMT from '../MarianaTek/FutureReservationMT.vue';
import CreditPackageExpirationMT from '../MarianaTek/CreditPackageExpirationMT.vue';
import IsVimeoCustomer from '../Vimeo/IsVimeoCustomer.vue';
import HasVimeoSubscription from '../Vimeo/HasVimeoSubscription.vue';

export const CONDITION_COMPONENT_MAPPER = {
  'ce919016-7dd9-4c50-97d4-64fe6d03f9d2': CreditPackageExpirationMT,
  '88d36c7a-5151-4e3d-9528-13007b0c5d4e': FutureReservationMT,
  '37a361cc-ded7-48b6-9d70-1c4b7aa08284': MadeAPurchaseMT,
  '5005b33e-6ea6-45fc-affd-4b2f184efebf': AllTimeVisitsMT,
  'e3d9c44d-a03c-4979-8a35-89c8003b2fb8': HomeLocationMT,
  '0567f82c-bd39-4850-b4f0-715fe8c8009d': HasAMembershipMT,
  '4d0702b6-53b4-4e51-ade3-dc9983c635ab': HasATagMT,
  'a59c23dc-9207-4690-887e-563af43188e8': NewProfileMT,
  '5898fb00-771c-44b8-b8f0-0a0f7da1fbc6': FirstVisitMT,
  '6696ed9d-bacc-445e-a8fa-0866201ad53f': NumberOfVisitsMT,
  '78b51a87-ca35-4132-8342-ae145b067fc3': FinishedACreditPackageMT,
  '928debf9-8856-41bf-8251-fbcb2776dd3c': StartsCreditPackageMT,
  'af56f4ee-3104-4e12-9ef4-00b0cda467cd': MembershipCancelledMT,
  '744156da-5aed-409d-a2cb-6436ae3a6e04': VisitsRemainingMT,
  'a037768c-a9cd-4250-abbe-062d27e1b78c': MTLastVisit,
  '253360f9-ec87-4ee4-8067-1b3f75007acf': MembershipExpirationMT,
  '5c48a13c-ac7f-4873-9d23-cba7b05f206e': MadeAPurchase,
  'f511f8f8-cd8f-40af-bc86-99b1faef9a02': HasBrandbotTag,
  '18da4f54-1615-4766-b5ee-c2e7b7334a67': AssignedBrandBotTag,
  'e5c8a7af-e573-4d53-82a1-0c8f99bacfec': Birthday,
  'b48aa38b-6476-485e-b4f8-f2b1bce1c679': Gender,
  '9ebf3698-2407-4d70-97f1-afa09adddac9': InteractedWithEmail,
  '2fad64a8-f2e4-47e7-9429-36b18877850a': Unsubscribed,
  '15929b17-3492-4bc6-91c2-253f7022b3b5': UnsubscribedSMS,
  'a848f0f6-29c9-4f85-a4d0-bc188f09670b': InSegment,
  '989c7172-3159-4846-98a9-298393002583': GeneralEvent,
  '65f2cd79-db45-4005-bea3-eeca722d4bea': LandedLandingPage,
  '79256903-1854-41c5-8b40-f256ed2c5fb8': FinishedLandingPage,
  'c9187025-81e2-4475-b469-cdc054a156a6': AbandonnedLandingPage,
  '7302c598-ab99-4091-9090-69850d4dc50e': AnsweredAForm,
  '956e61a7-73be-4c41-9a7c-9b7958352b93': AnsweredWaiver,
  'c9c2da63-8389-4b71-9c7b-5a140966435d': PurchasedAService,
  'fb30f318-f078-4263-87d9-c990337a26bd': PurchasedRetail,
  '033c6574-fc3d-4ee8-9970-889790c432d6': ActivatedPurchase,
  '033c6574-fc3d-4ee8-9970-889790c432c5': FirstPurchase,
  '202eac6b-5e86-491a-89f6-b306bd101800': CreatedMindbodyProfile,
  'af62480f-6da6-4519-9d24-de4996a30d98': FirstVisit,
  '929b071b-bae1-47c9-92a4-ad80c9669e76': ClassVisitBehavior,
  'e3d63f59-26d8-4b59-b8db-c7517c1d9b15': AppointmentBehavior,
  // '8bd62185-5edd-4dab-a03d-5fd64111c385': EnrollmentBehavior,
  'd2b29794-384f-4e75-9ac8-5fe1b4d9c92f': LastVisit,
  '82584fc8-ba77-4f57-982a-68f8a52828cb': NumberVisits,
  '8cfb3bd2-1742-4be3-9ff6-51a9a42241d8': MilestoneVisits,
  'd323c020-0569-4f1e-ab1d-f56672d66610': IsAMember,
  '247b2e14-1b8f-4886-9300-2002453a045b': HasMindbodyIndex,
  '61cd69a1-5a1e-4b40-bcc1-1deab882100c': AssignedMindbodyIndex,
  'd2916b8f-c632-4bc3-a827-ed92306ba5be': IsAProspect,
  'bcaae287-30a7-4d31-a591-13d55f17b463': BecameAProspect,
  '27fb545f-fc3f-4cd0-9b4c-6de1983a3a8b': BecameAMember,
  '8c9b97d5-9656-47f7-a9de-86871d9402b0': TerminatedMembership,
  '78dafa01-5b3a-428d-91f1-c96b77440661': OutOfTowners,
  'ac08df3e-b14a-4760-8068-54585cb19d9e': JoinedSignupForm,
  '5a03d4d7-648c-47a3-99a0-2b9b51b38886': PreferredLocation,
  '60e30ad7-0fdf-46f8-a691-b3d2705cd192': FutureReservation,
  '3992bfd3-9d39-4811-86d2-0e85675001d6': RepliedToSMSWithKeyword,
  '72a8d969-dc52-4131-a1a6-0feb2123a92f': FunnelStage,
  '14eae5d2-4de0-4128-bba6-93b3f604d93f': ActiveClassPackage,
  '68d7c04d-049a-4554-9925-913a07b86e9f': ClassPackageExpired,
  'a80f3899-6b98-49ed-9a3b-e87f1b11be17': FinishedClassPackage,
  'ff56be42-b88b-4abe-82b3-c47e5d485660': Purchase,
  '1e6a8fb2-8205-41fa-87a8-a46a0c2327dd': PikeNumberOfVisits,
  '36fd8c92-65ea-4395-8429-c443afad1eae': StartsAPlan,
  '3c4060ad-f432-4655-9932-15ddc09908c1': CancelledAPlan,
  '2d5f2b5c-1620-451a-96fb-0f96bab671e0': HasAPlan,
  '737adbd7-24b9-417f-a079-d245cd96a33c': Pike13CreatedProfile,
  '10f161c2-3998-4922-a720-31bfba7744ff': PikeLastVisit,
  '919d821d-4f0c-4993-b916-f02607fd901f': PikeFirstVisit,
  'b0e97a9c-6cb4-4881-bacb-34e41e2cfeda': PikeIsAMember,
  '383a2307-b002-467e-b22a-217ee9660a80': PikeHasPaymentOnFile,
  'ce7443b8-75f9-4149-8a13-7db1577bf2d2': PikeVisitBehavior,
  'b4d57f9f-2515-42d3-8e17-4e48d106586e': PikeCustomFields,
  '8cdf7ca6-5f7d-416d-b1ba-23386c7ebff0': PikeFutureReservation,
  'ff738193-e67f-4c0c-9529-c791740a9f45': PlanEnded,
  'fd44a734-bbd7-48d7-ae0b-d8399a8e37aa': IsStaffMember,
  '39009e2f-a4ec-4dc4-8670-0bfb69c5ca9d': PikeIsAGuardian,
  'ebcd7844-1439-4952-a178-ee8aaf1f045a': PikeHasAccountCredit,
  '4a8fa253-b3ea-462d-a160-5447375af8f1': NewInvoice,
  '37a361cc-ded7-48b6-9d70-1c4b7aa08285': ATCartAbandonment,
  '71f9ae9e-b852-40c1-b6c6-f79322f7f4bf': IsVimeoCustomer,
  'feb848d2-d242-44b4-8754-80ef489aa963': HasVimeoSubscription,
};

export default CONDITION_COMPONENT_MAPPER;
