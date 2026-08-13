<template>
  <Form :uuid="uuid" v-slot="{ form, activeTab, utmFields }">
    <FormTabsContent
      :form="form"
      :activeTab="activeTab"
      :utmFields="utmFields"
    />
  </Form>
</template>
<script setup>
import FormTabsContent from './FormTabsContent.vue';
import Form from './Form.vue';

defineProps(['uuid']);
</script>
