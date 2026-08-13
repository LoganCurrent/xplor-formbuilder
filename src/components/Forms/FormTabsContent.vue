<template>
  <div>
    <FormBuilder
      data-test-form-builder
      v-if="activeTab === tabs.CREATE"
      :form="form"
    />
    <FormDesign
      data-test-form-design
      v-if="activeTab === tabs.DESIGN"
      :form="form"
      :utm="utmFields"
    />
    <FormEmbed
      data-test-form-embed
      v-if="activeTab === tabs.EMBED"
      :form="form"
    />
    <FormInsights
      data-test-form-insights
      v-if="activeTab === tabs.INSIGHTS"
      :form="form"
    />
    <FormMarketing
      data-test-form-mkting
      v-if="activeTab === tabs.MKTING"
      :form="form"
    />
    <template v-if="activeTab === tabs.ADVANCED">
      <FormAdvancedMbo
        data-test-form-advanced-mbo
        v-if="store.getters.currentUserActiveVendor === 'mindbody'"
        :form="form"
        type="form"
      />
      <FormAdvancedOneClick
        data-test-form-advanced-one-click
        v-else-if="store.getters.currentUserActiveVendor === 'marianatek'"
        :form="form"
      />
      <FormAdvanced data-test-form-advanced v-else :form="form" />
    </template>
    <FormHqSyncManager
      data-test-form-hqsync-manager
      v-if="activeTab === tabs.HQ_SYNC_MANAGER"
      :hqForm="form"
    />
  </div>
</template>

<script setup>
import FormBuilder from './Form/FormBuilder.vue';
import FormDesign from './Form/FormDesign.vue';
import FormEmbed from './Form/FormEmbed.vue';
import FormInsights from './Form/FormInsights.vue';
import FormMarketing from './Form/FormMarketing.vue';
import FormAdvanced from './Form/FormAdvanced.vue';
import FormAdvancedOneClick from './Form/FormAdvancedOneClick.vue';
import FormAdvancedMbo from './Form/FormAdvancedMbo.vue';
import FormHqSyncManager from './Form/FormHqSyncManager.vue';
import tabs from './FormTabs.enum';
import store from '@/store';

defineProps(['form', 'activeTab', 'utmFields']);
</script>
