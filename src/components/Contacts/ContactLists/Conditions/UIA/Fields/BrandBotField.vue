<template>
  <div :title="selectedCondition.uuid" style="width: 100%; min-height: 33vh">
    <!-- Marianatek conditions -->
    <HomeLocationMT
      v-if="selectedCondition.uuid === 'e3d9c44d-a03c-4979-8a35-89c8003b2fb8'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
    />
    <AllTimeVisitsMT
      v-if="selectedCondition.uuid === '5005b33e-6ea6-45fc-affd-4b2f184efebf'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <HasAMembershipMT
      v-if="selectedCondition.uuid === '0567f82c-bd39-4850-b4f0-715fe8c8009d'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <VisitsRemainingMT
      v-if="selectedCondition.uuid === '744156da-5aed-409d-a2cb-6436ae3a6e04'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <HasATagMT
      v-if="selectedCondition.uuid === '4d0702b6-53b4-4e51-ade3-dc9983c635ab'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <NewProfileMT
      v-if="selectedCondition.uuid === 'a59c23dc-9207-4690-887e-563af43188e8'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <MTLastVisit
      v-if="selectedCondition.uuid === 'a037768c-a9cd-4250-abbe-062d27e1b78c'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <StartsCreditPackageMT
      v-if="selectedCondition.uuid === '928debf9-8856-41bf-8251-fbcb2776dd3c'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <FirstVisitMT
      v-if="selectedCondition.uuid === '5898fb00-771c-44b8-b8f0-0a0f7da1fbc6'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <NumberOfVisitsMT
      v-if="selectedCondition.uuid === '6696ed9d-bacc-445e-a8fa-0866201ad53f'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <MembershipCancelledMT
      v-if="selectedCondition.uuid === 'af56f4ee-3104-4e12-9ef4-00b0cda467cd'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <MembershipExpirationMT
      v-if="selectedCondition.uuid === '253360f9-ec87-4ee4-8067-1b3f75007acf'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <FinishedACreditPackageMT
      v-if="selectedCondition.uuid === '78b51a87-ca35-4132-8342-ae145b067fc3'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <MadeAPurchaseMT
      v-if="selectedCondition.uuid === '37a361cc-ded7-48b6-9d70-1c4b7aa08284'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <FutureReservationMT
      v-if="selectedCondition.uuid === '88d36c7a-5151-4e3d-9528-13007b0c5d4e'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <CreditPackageExpirationMT
      v-if="selectedCondition.uuid === 'ce919016-7dd9-4c50-97d4-64fe6d03f9d2'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :goalList="goalList"
    />
    <!-- BrandBot Conditions -->
    <Birthday
      v-if="selectedCondition.uuid === 'e5c8a7af-e573-4d53-82a1-0c8f99bacfec'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
    />
    <Gender
      v-if="selectedCondition.uuid === 'b48aa38b-6476-485e-b4f8-f2b1bce1c679'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
    />
    <InteractedWithEmail
      v-if="selectedCondition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
    />
    <JoinedSignupForm
      v-if="selectedCondition.uuid === 'ac08df3e-b14a-4760-8068-54585cb19d9e'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <Unsubscribed
      v-if="selectedCondition.uuid === '2fad64a8-f2e4-47e7-9429-36b18877850a'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <HasBrandbotTag
      v-if="selectedCondition.uuid === 'f511f8f8-cd8f-40af-bc86-99b1faef9a02'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <AssignedBrandBotTag
      v-if="selectedCondition.uuid === '18da4f54-1615-4766-b5ee-c2e7b7334a67'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <PreferredLocation
      v-if="selectedCondition.uuid === '5a03d4d7-648c-47a3-99a0-2b9b51b38886'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :locations="locations"
    />
    <InSegment
      v-if="selectedCondition.uuid === 'a848f0f6-29c9-4f85-a4d0-bc188f09670b'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :locations="locations"
    />
    <RepliedToSMSWithKeyword
      v-if="selectedCondition.uuid === '3992bfd3-9d39-4811-86d2-0e85675001d6'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
    />
    <FunnelStage
      v-if="selectedCondition.uuid === '72a8d969-dc52-4131-a1a6-0feb2123a92f'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
    />
    <GeneralEvent
      v-if="selectedCondition.uuid === '989c7172-3159-4846-98a9-298393002583'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <LandedLandingPage
      v-if="selectedCondition.uuid === '65f2cd79-db45-4005-bea3-eeca722d4bea'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <FinishedLandingPage
      v-if="selectedCondition.uuid === '79256903-1854-41c5-8b40-f256ed2c5fb8'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <AbandonnedLandingPage
      v-if="selectedCondition.uuid === 'c9187025-81e2-4475-b469-cdc054a156a6'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <AnsweredAForm
      v-if="selectedCondition.uuid === '7302c598-ab99-4091-9090-69850d4dc50e'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <AnsweredWaiver
      v-if="selectedCondition.uuid === '956e61a7-73be-4c41-9a7c-9b7958352b93'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
    <UnsubscribedSMS
      v-if="selectedCondition.uuid === '15929b17-3492-4bc6-91c2-253f7022b3b5'"
      :cancelProps="cancelProps"
      :editedRule="editedRule"
      :condition="selectedCondition"
      :enrollment="enrollment"
      :goalList="goalList"
    />
  </div>
</template>

<script>
import HomeLocationMT from '../../MarianaTek/HomeLocationMT.vue';
import AllTimeVisitsMT from '../../MarianaTek/AllTimeVisitsMT.vue';
import HasAMembershipMT from '../../MarianaTek/HasAMembershipMT.vue';
import VisitsRemainingMT from '../../MarianaTek/VisitsRemainingMT.vue';
import HasATagMT from '../../MarianaTek/HasATagMT.vue';
import NewProfileMT from '../../MarianaTek/NewProfileMT.vue';
import MTLastVisit from '../../MarianaTek/MTLastVisit.vue';
import StartsCreditPackageMT from '../../MarianaTek/StartsCreditPackageMT.vue';
import FirstVisitMT from '../../MarianaTek/FirstVisitMT.vue';
import NumberOfVisitsMT from '../../MarianaTek/NumberOfVisitsMT.vue';
import MembershipCancelledMT from '../../MarianaTek/MembershipCancelledMT.vue';
import MembershipExpirationMT from '../../MarianaTek/MembershipExpirationMT.vue';
import FinishedACreditPackageMT from '../../MarianaTek/FinishedACreditPackageMT.vue';
import MadeAPurchaseMT from '../../MarianaTek/MadeAPurchaseMT.vue';
import FutureReservationMT from '../../MarianaTek/FutureReservationMT.vue';
import CreditPackageExpirationMT from '../../MarianaTek/CreditPackageExpirationMT.vue';
import Birthday from '../../Birthday.vue';
import Gender from '../../Gender.vue';
import JoinedSignupForm from '../../JoinedSignupForm.vue';
import Unsubscribed from '../../Unsubscribed.vue';
import HasBrandbotTag from '../../HasBrandbotTag.vue';
import AssignedBrandBotTag from '../../AssignedBrandBotTag.vue';
import PreferredLocation from '../../PreferredLocation.vue';
import InSegment from '../../InSegment.vue';
import RepliedToSMSWithKeyword from '../../RepliedToSMSWithKeyword.vue';
import FunnelStage from '../../FunnelStage.vue';
import GeneralEvent from '../../GeneralEvent.vue';
import LandedLandingPage from '../../LandedLandingPage.vue';
import FinishedLandingPage from '../../FinishedLandingPage.vue';
import AbandonnedLandingPage from '../../AbandonnedLandingPage.vue';
import AnsweredAForm from '../../AnsweredAForm.vue';
import AnsweredWaiver from '../../AnsweredWaiver.vue';
import UnsubscribedSMS from '../../UnsubscribedSMS.vue';
import InteractedWithEmail from '../../InteractedWithEmail.vue';

export default {
  name: 'BrandBotField',
  components: {
    HomeLocationMT,
    AllTimeVisitsMT,
    HasAMembershipMT,
    VisitsRemainingMT,
    HasATagMT,
    NewProfileMT,
    MTLastVisit,
    StartsCreditPackageMT,
    FirstVisitMT,
    NumberOfVisitsMT,
    MembershipCancelledMT,
    MembershipExpirationMT,
    FinishedACreditPackageMT,
    MadeAPurchaseMT,
    FutureReservationMT,
    CreditPackageExpirationMT,
    InteractedWithEmail,
    UnsubscribedSMS,
    AnsweredWaiver,
    AnsweredAForm,
    AbandonnedLandingPage,
    FinishedLandingPage,
    LandedLandingPage,
    GeneralEvent,
    FunnelStage,
    RepliedToSMSWithKeyword,
    InSegment,
    PreferredLocation,
    AssignedBrandBotTag,
    HasBrandbotTag,
    Unsubscribed,
    JoinedSignupForm,
    Gender,
    Birthday,
  },

  props: [
    'editedRule',
    'selectedCondition',
    'enrollment',
    'goalList',
    'cancelProps',
  ],
  data() {
    return {
      locations: [],
    };
  },
};
</script>

<style scoped></style>
