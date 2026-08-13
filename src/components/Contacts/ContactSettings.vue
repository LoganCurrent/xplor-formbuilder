<template>
  <div class="v2__card">
    <div class="card-body">
      <div class="v2__heading" style="margin-bottom: 2rem">
        Guardians Relationship Settings
      </div>

      <BBForm ref="relationship" @submit.prevent>
        <BBFormItem>
          <ApolloChoicelist
            v-model="action"
            name="guardian_action"
            :choices="[
              {
                label: 'Send an email to the guardians of this account instead',
                value: 'replace',
              },
              {
                label: 'Send a copy of the email to the guardians',
                value: 'copy',
              },
            ]"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            :loading="loading"
            @click.stop="saveSettings"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['contactId', 'childBehavior'],
  data() {
    return {
      loading: false,
      action: this.childBehavior,
    };
  },
  methods: {
    saveSettings() {
      const payload = {
        child_behavior: this.action,
      };

      this.loading = true;

      api
        .editContact(this.contactId, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
