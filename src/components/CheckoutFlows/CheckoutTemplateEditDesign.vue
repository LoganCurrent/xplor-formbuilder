<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <div class="v2__heading">Design this Landing Page</div>
            <div>
              <a
                href="#advanced"
                class="advanced"
                @click.prevent="toggleAdvanced"
                >{{ advanced ? 'Hide' : 'Show' }} Advanced</a
              >
              <ApolloButton
                variant="primary"
                @click.stop="saveDetails"
                :disabled="!allFieldsValid"
                >Save and Exit</ApolloButton
              >
            </div>
          </div>
          <div class="modal-body">
            <div class="bb-container modal-container">
              <aside class="bb-aside side-width">
                <BBForm @submit.prevent>
                  <div v-for="field in fieldsComputed" :key="field.order">
                    <hr v-if="field.type === 'divider'" />
                    <BBFormItem v-if="field.type !== 'divider'">
                      <label>{{ field.label }}</label>

                      <ApolloInput
                        type="number"
                        v-model.number="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'number'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloInput
                        type="text"
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'text'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloInput
                        multiline
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'long-text'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloSelect
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'font-family'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :choices="fontChoices"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloInputFile
                        :ref="fields.key"
                        accept="image/*"
                        :data="{ key: field.key }"
                        :http-request="changeLogo"
                        v-if="field.type === 'image'"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      >
                        <ApolloButton size="sm" variant="secondary"
                          >Change Image</ApolloButton
                        >
                      </ApolloInputFile>

                      <div>
                        <ApolloInputColor
                          size="medium"
                          show-alpha
                          v-model="formFields[field.key]"
                          v-if="field.type === 'color'"
                          @change="validateField($event, field)"
                          :error="fieldErrors[field.key]"
                        />
                      </div>
                      <div class="display-caption subdued">
                        {{ field.helper }}
                      </div>
                    </BBFormItem>
                  </div>
                </BBForm>
              </aside>
              <main class="bb-main">
                <div class="heading">Preview</div>
                <div class="preview">
                  <div class="browser-container">
                    <div class="circles">
                      <div class="circle"></div>
                      <div class="circle"></div>
                      <div class="circle"></div>
                    </div>
                    <div class="input"></div>
                    <div class="circles">
                      <div class="circle"></div>
                      <div class="circle"></div>
                      <div class="circle"></div>
                    </div>
                  </div>
                  <iframe
                    id="iframe"
                    src=""
                    class="preview-rendering"
                    height="100vh"
                  ></iframe>
                </div>
              </main>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import _ from 'lodash';
import EventBus from '@/event-bus';
import * as api from '@/api';
import Fonts from '@/values/fonts';
import updateLandingPageURL from '@/utils/updateLandingPageURL';

export default {
  props: ['checkoutflow', 'template'],
  data() {
    return {
      advanced: false,
      settings: {
        template: {},
      },
      fonts: Fonts,
      rules: {
        number: [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        text: [{ message: 'required', validator: (value) => !!value }],
        'long-text': [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        'font-family': [
          {
            message: 'required',
            validator: (value) => !!value,
          },
        ],
        color: [{ message: 'required', validator: (value) => !!value }],
        image: [{ message: 'required', validator: (value) => !!value }],
      },
      fieldErrors: {},
      formFields: {},
    };
  },
  created() {
    this.fetchPreview();

    if (this.template && this.template.fields) {
      const fields = JSON.parse(this.template.fields);
      // eslint-disable-next-line
      for (const k in fields) {
        // eslint-disable-next-line
        if (
          fields[k].hasOwnProperty('key') &&
          fields[k].hasOwnProperty('default')
        ) {
          this.formFields = {
            ...this.formFields,
            [fields[k].key]: fields[k].default,
          };
        }

        // eslint-disable-next-line
        if (
          fields[k].hasOwnProperty('key') &&
          !fields[k].hasOwnProperty('default')
        ) {
          this.formFields = {
            ...this.formFields,
            [fields[k].key]: '',
          };
        }
      }
    }

    if (this.checkoutflow.settings && this.checkoutflow.settings.template) {
      const savedTemplate = this.checkoutflow.settings.template;
      // eslint-disable-next-line
      for (const k in savedTemplate) {
        // eslint-disable-next-line
        if (Object.prototype.hasOwnProperty.call(savedTemplate, k)) {
          this.formFields = {
            ...this.formFields,
            [k]: savedTemplate[k],
          };
        }
      }
    }
  },
  computed: {
    allFieldsValid() {
      for (const field of this.fieldsComputed) {
        const rules = this.rules[field.type];
        const value = this.formFields[field.key];
        const hasError = rules?.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
    fontChoices() {
      return this.fonts.map((item) => ({
        label: item.label,
        value: item.label,
      }));
    },
    fields() {
      if (this.template) {
        return JSON.parse(this.template.fields).sort((f) => f.order);
      }

      return null;
    },
    fieldsComputed() {
      if (!this.advanced) {
        return this.fields.filter((f) => !f.advanced);
      }

      return this.fields;
    },
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field.type];
      const failedRule = rules.find((rule) => !rule.validator(value));

      this.fieldErrors = {
        ...this.fieldErrors,
        [field.key]: failedRule?.message || '',
      };

      if (!failedRule) {
        this.fieldEdited();
      }
    },
    toggleAdvanced() {
      this.advanced = !this.advanced;
    },
    fieldEdited: _.debounce(function customFunction() {
      const payload = {
        settings: {
          template: this.formFields,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then(() => {
          this.fetchPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }, 200),
    closeModal() {
      EventBus.$emit('close_edit');
    },
    refreshPage() {
      EventBus.$emit('checkoutflow.refresh');
    },
    fetchPreview() {
      const payload = {
        checkoutflow_uuid: this.checkoutflow.uuid,
        template_id: this.template.id,
      };

      api
        .getLandingPageTemplatePreview(
          payload,
          this.$store.getters.currentAccountSubdomain
        )
        .then((response) => {
          this.$nextTick(() => {
            if (
              this.$store.getters.featureFlags.landingPageEditDesignUrlRewrite
            ) {
              try {
                response = updateLandingPageURL(response);
              } catch {
                // URL rewrite failed; use unmodified preview response
              }
            }
            const iframe = document.getElementById('iframe');
            iframe?.contentWindow.document.open();
            iframe?.contentWindow.document.write(response);
            iframe?.contentWindow.document.close();
          });
        });
    },
    saveDetails() {
      const payload = {
        settings: {
          template: this.formFields,
        },
      };
      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    changeLogo(payload) {
      const key = payload.data.key;

      const formData = new FormData();
      formData.append('image_file', payload.file, payload.file.name);
      formData.append('key', key);
      formData.append('checkoutflow_id', this.checkoutflow.id);

      api
        .uploadImageCheckoutFlow(formData)
        .then((response) => {
          const previousUrl = this.formFields[key];
          this.formFields[key] = response.url;
          return api
            .updateCheckoutFlow(
              {
                settings: {
                  template: this.formFields,
                },
              },
              this.checkoutflow.id
            )
            .catch((err) => {
              this.formFields[key] = previousUrl;
              throw err;
            });
        })
        .then(() => {
          this.fetchPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-dialog {
  max-width: 100vw;
  margin: 0;
}

.modal-content {
  height: 100vh;
  border-radius: 0;
}

.modal-body {
  padding: 0;
  max-height: none !important;
}

.modal .modal-content .modal-header {
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
}

.modal .modal-content .modal-header .advanced {
  color: #8b9bac;
  font-size: 0.75rem;
  margin-right: 1rem;
}

.modal-body > .modal-container > .bb-aside {
  height: calc(100vh - 3.75rem);
  min-height: calc(100vh - 3.75rem);
  padding: 1.5rem;
}

.modal-body > .modal-container > .bb-main {
  height: calc(100vh - 3.75rem);
  min-height: calc(100vh - 3.75rem);
}

.heading {
  font-size: 0.75rem;
  line-height: 1.33;
  color: #617080;
  margin-bottom: 2.5rem;
}

.preview {
  width: 100%;
}

.preview .bb-aside {
  display: flex;
  align-items: center;
  padding: 100px 60px;
}

.preview .bb-main {
  padding-right: 0px;
  padding-left: 0px;
  background-position: 447px 50%;
  background-repeat: no-repeat;
  background-attachment: fixed;
}

.paragraph {
  color: #777;
  font-size: 1rem;
  line-height: 150%;
}

.right-side {
  background-size: cover;
  background-repeat: no-repeat;
  background-repeat: fixed;
  background-image: linear-gradient(
    180deg,
    rgba(0, 0, 0, 0.5),
    rgba(0, 0, 0, 0.5)
  );
  display: flex;
  justify-content: center;
  align-items: center;
}

.right-side > .widget {
  width: 15rem;
  height: 10rem;
  background-color: white;
}

.widget .bb-card {
  width: 100%;
  .bb-card__body {
    padding-bottom: 0;
  }
}

.widget .name {
  font-size: 1.125rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
  margin-bottom: 0.5rem;
}

.widget .description {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(0, 21, 42);
  margin-bottom: 1.5rem;
}

.widget .pricing {
  margin-bottom: 2.5rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.widget .pricing .old {
  text-decoration: line-through;
  color: rgb(97, 112, 128);
  margin-right: 0.5rem;
}

.widget .footer {
  margin-top: 1rem;
  padding: 1rem;
  background-color: var(--xpl-color-background-lm);
  font-size: 0.625rem;
  font-weight: 700;
  color: rgb(97, 112, 128);
  text-align: center;
  margin-right: -20px;
  margin-left: -20px;
}

.widget .footer a {
  color: #2e4457;
  text-decoration: underline;
}

.display-caption.subdued {
  line-height: 1.25rem;
}

.preview-rendering * {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.preview-rendering {
  width: 100%;
  max-width: 100%;
  margin-right: auto;
  margin-left: auto;
  transition: all 300ms ease-in-out;
  /*pointer-events: none !important;*/
}

iframe.preview-rendering {
  display: block;
  margin-left: auto;
  margin-right: auto;
  border: none;
  width: 100%;
  height: auto;
  overflow: hidden;
  overflow-y: scroll;
  height: 40rem;
}

iframe.preview-rendering.mobile {
  max-width: 320px;
}

.browser-container {
  display: -webkit-box;
  display: -webkit-flex;
  display: -ms-flexbox;
  display: flex;
  height: 45px;
  padding-top: 10px;
  padding-bottom: 10px;
  -webkit-box-pack: justify;
  -webkit-justify-content: space-between;
  -ms-flex-pack: justify;
  justify-content: space-between;
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
  background-color: #dee1e6;
}

.circles {
  height: 100%;
  display: -webkit-box;
  display: -webkit-flex;
  display: -ms-flexbox;
  display: flex;
  padding-right: 20px;
  padding-left: 20px;
  -webkit-box-align: center;
  -webkit-align-items: center;
  -ms-flex-align: center;
  align-items: center;
}

.circles .circle {
  width: 10px;
  height: 10px;
  margin-right: 10px;
  border-radius: 100px;
  background-color: #fff;
}

.input {
  height: 100%;
  min-width: 60%;
  border-radius: 40px;
  background-color: hsla(0, 0%, 100%, 0.54);
}

.side-width {
  min-width: 20%;
}
</style>
