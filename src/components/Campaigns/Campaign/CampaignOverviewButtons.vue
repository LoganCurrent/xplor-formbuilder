<template>
  <div :class="{ 'add-contacts-v2': campaignPageV2, 'add-contacts': true }">
    <div
      :class="{ 'contact-header': true, 'contact-header-v2': campaignPageV2 }"
    >
      <xpl-icon
        v-if="campaignPageV2"
        icon="person-add"
        size="20"
        background-color="transparent"
      ></xpl-icon
      >Manually add contacts or a segment
    </div>
    <span
      class="contact-subdued-text"
      :class="{ 'general-changes-v2': campaignPageV2 }"
    >
      Add specific contacts or previously created segments that may be missed by
      the entry criteria above
    </span>
    <div
      class="add-contacts__buttons"
      :class="{ 'general-changes-v2': campaignPageV2 }"
    >
      <div>
        <ApolloTooltip
          v-if="!disable_add_contact_popover"
          position="bottom-middle"
          :text="add_contact_popover_text"
        >
          <ApolloButton :disabled="true" variant="secondary"
            >Add Contacts</ApolloButton
          >
        </ApolloTooltip>
        <ApolloButton
          v-else
          variant="secondary"
          @click="show_add_contact_modal = true"
          >Add Contacts</ApolloButton
        >
      </div>
      <div>
        <ApolloTooltip
          v-if="!disable_add_segment_popover"
          position="bottom-middle"
          :text="add_segment_popover_text"
        >
          <ApolloButton :disabled="true" variant="secondary"
            >Add Segment</ApolloButton
          >
        </ApolloTooltip>
        <ApolloButton
          v-else
          variant="secondary"
          @click="show_add_segment_modal = true"
          >Add Segment</ApolloButton
        >
      </div>
    </div>
    <AddContactModal v-if="this.show_add_contact_modal" :uuid="campaign.uuid" />
    <AddSegmentModal v-if="this.show_add_segment_modal" :uuid="campaign.uuid" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import AddContactModal from './AddContactModal.vue';
import AddSegmentModal from './AddSegmentModal.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  props: {
    uuid: {
      type: String,
      required: true,
    },
    campaign_prop: {
      type: Object,
      required: true,
    },
    add_contact_popover_text: {
      type: String,
      default: '',
    },
    add_segment_popover_text: {
      type: String,
      default: '',
    },
    disable_add_contact: Boolean,
    disable_add_contact_popover: Boolean,
    disable_add_segment: Boolean,
    disable_add_segment_popover: Boolean,
  },
  components: {
    AddContactModal,
    AddSegmentModal,
    ApolloTooltip,
    ApolloButton,
  },
  data() {
    return {
      loading: false,
      campaign: null,
      contacts_expire: false,
      show_add_contact_modal: false,
      show_add_segment_modal: false,
    };
  },
  created() {
    this.campaign = this.campaign_prop;
  },
  mounted() {
    EventBus.$on('add_segment_modal.close', () => {
      this.show_add_segment_modal = false;
    });
    EventBus.$on('add_contact_modal.close', () => {
      this.show_add_contact_modal = false;
    });
  },
  computed: {
    campaignPageV2() {
      return this.$store.getters.featureFlags.campaignPageV2;
    },
  },
  beforeUnmount() {
    EventBus.$off('add_segment_modal.close');
    EventBus.$off('add_contact_modal.close');
  },
};
</script>
<style lang="scss" scoped>
.add-contacts {
  &__buttons {
    display: flex;
    gap: 10px;
    margin-top: 2rem;
  }
}

.contact-header {
  font-size: 14px;
  font-style: normal;
  font-weight: 700;
  line-height: 18px;
  letter-spacing: 0em;
  color: rgb(29, 54, 75);
  display: flex;
  align-items: center;
  gap: 8px;
}
.contact-subdued-text {
  font-size: 12px;
  font-style: normal;
  font-weight: 400;
  line-height: 15px;
  letter-spacing: 0em;
  text-align: left;
  color: #617080;
  margin: 4px 0 16px 0;
  display: block;
}

.add-contacts.add-contacts-v2 {
  margin-left: 0;
}

.general-changes-v2 {
  padding-left: 2rem;
  width: 480px;
}

.contact-header.contact-header-v2 {
  font-weight: 500;
  font-size: var(--xpl-size-font-title-4);
}
</style>
