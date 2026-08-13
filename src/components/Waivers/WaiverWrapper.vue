<template>
  <Form :uuid="uuid" :isWaiver="true" v-slot="{ form, activeTab, utmFields }">
    <WaiverTabsContent
      :form="form"
      :activeTab="activeTab"
      :utmFields="utmFields"
    />
  </Form>
</template>
<script setup>
import Form from '../Forms/Form.vue';
import WaiverTabsContent from './WaiverTabsContent.vue';

defineProps(['uuid']);
</script>
