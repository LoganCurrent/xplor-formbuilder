<template>
  <div>
    <WaiverBuilder
      data-test-waiver-builder
      v-if="activeTab === tabs.CREATE"
      :form="form"
    />
    <WaiverDesign
      data-test-waiver-design
      v-if="activeTab === tabs.DESIGN"
      :form="form"
    />
    <FormEmbed
      data-test-waiver-embed
      v-if="
        activeTab === tabs.EMBED && store.getters.featureFlags.enableWaiverEmbed
      "
      :form="form"
    />
    <WaiverInsights
      data-test-waiver-insights
      v-if="activeTab === tabs.INSIGHTS"
      :form="form"
    />
    <WaiverMarketing
      data-test-waiver-mkting
      v-if="activeTab === tabs.MKTING"
      :form="form"
    />
    <FormHqSyncManager
      data-test-waiver-hqsync-manager
      v-if="activeTab === tabs.HQ_SYNC_MANAGER"
      :hqForm="form"
    />

    <template v-if="activeTab === tabs.ADVANCED">
      <WaiverAdvancedMbo
        data-test-waiver-advanced-mbo
        v-if="store.getters.currentUserActiveVendor === 'mindbody'"
        :form="form"
        type="waiver"
      />
      <WaiverAdvancedMT
        data-test-waiver-advancedmt
        v-else-if="store.getters.currentUserActiveVendor === 'marianatek'"
        :form="form"
      />
      <WaiverAdvanced data-test-waiver-advanced v-else :form="form" />
    </template>
  </div>
</template>

<script setup>
import WaiverBuilder from './Waiver/WaiverBuilder.vue';
import WaiverDesign from './Waiver/WaiverDesign.vue';
import WaiverInsights from './Waiver/WaiverInsights.vue';
import WaiverMarketing from './Waiver/WaiverMarketing.vue';
import WaiverAdvanced from './Waiver/WaiverAdvanced.vue';
import WaiverAdvancedMT from './Waiver/WaiverAdancedMT.vue';
import WaiverAdvancedMbo from '../Forms/Form/FormAdvancedMbo.vue';
import FormHqSyncManager from '../Forms/Form/FormHqSyncManager.vue';
import FormEmbed from '../Forms/Form/FormEmbed.vue';
import tabs from './WaiverTabs.enum';
import store from '@/store';

defineProps(['form', 'activeTab', 'utmFields']);
</script>
