<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Edit Template
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm>
              <BBFormItem>
                <label>Name</label>
                <ApolloInput type="text" v-model="template.name" />
              </BBFormItem>
              <BBFormItem>
                <label>Subject</label>
                <ApolloInput type="text" v-model="template.subject" />
              </BBFormItem>
              <BBFormItem>
                <label>Pre-Header Text</label>
                <ApolloInput type="text" v-model="template.pre_header_text" />
              </BBFormItem>
              <BBFormItem>
                <label>Body</label>
                <ApolloInput multiline v-model="mjml" rows="5" />
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  variant="primary"
                  @click="saveTemplate"
                  :loading="loading"
                  >Save</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import axios from 'axios';
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['templateProp'],
  computed: {
    template() {
      return this.templateProp;
    },
  },
  data() {
    return {
      loading: false,
      mjml: null,
    };
  },
  created() {
    this.getMjmlVersion();
  },
  methods: {
    getMjmlVersion() {
      if (this.template.type !== 'full') {
        this.mjml = this.template.body;
        return;
      }

      const payload = {
        payload: JSON.parse(this.template.body),
      };

      axios
        .post('https://livepreview.brndbot.net/template/json2mjml', payload)
        .then((response) => {
          this.mjml = response.data;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('edit_template.close');
    },
    saveTemplate() {
      this.loading = true;

      const template = this.template;
      delete template.body;

      const payload = {
        brandbot: true,
        template,
        mjml: this.mjml,
      };
      api
        .updateEmailTemplatesSaved(this.template.id, payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.closeModal();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  max-height: none;
}
</style>
