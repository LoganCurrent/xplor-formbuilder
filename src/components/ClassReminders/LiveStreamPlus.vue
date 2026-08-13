<template>
  <div>
    <div class="bb-row heading">
      <div class="bb-col" style="width: 50%">
        <div class="display-medium">Re-opening Waiver</div>
      </div>
    </div>

    <BbCard class="bb-card" v-loading="loading">
      <div class="display-small">
        Email clients who do not have a Required Waiver signed for in person
        classes
      </div>
      <BBForm>
        <BBFormItem>
          <label>Do you want to enable this feature?</label>
          <div>
            <ApolloChoicelist
              v-model="enable"
              name="enable_feature"
              :choices="[
                { label: 'Yes, send an email', value: true },
                { label: 'No, disable', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="enable">
          <label>Use the following template</label>
          <ApolloSelect
            v-model="template_id"
            style="width: 100%"
            value-key="id"
            :choices="templateChoices"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton variant="primary" @click="saveTemplate"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import {
  getClassRemindersTemplates,
  getCovidTemplate,
  saveCovidTemplate,
} from '@/api';

export default {
  data() {
    return {
      loading: false,
      template_id: null,
      enable: false,
      templates: [],
    };
  },
  created() {
    this.fetchCovidTemplate();
    this.getTemplates();
  },
  computed: {
    templateChoices() {
      return this.templates.map((template) => ({
        label: template.name,
        value: template.id,
      }));
    },
  },
  methods: {
    getTemplates() {
      getClassRemindersTemplates('saved')
        .then((response) => {
          this.templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveTemplate() {
      this.loading = true;
      const payload = {
        template_id: this.template_id,
      };

      if (!this.enable) {
        payload.template_id = null;
      }

      saveCovidTemplate(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchCovidTemplate() {
      getCovidTemplate()
        .then((response) => {
          this.template_id = response.template_id;
          if (this.template_id) {
            this.enable = true;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.display-medium {
  margin-bottom: 2.625rem;
}

.display-small {
  margin-bottom: 1rem;
}

.bb-card + .bb-card {
  margin-top: 1.5rem;
}
</style>
