<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <div data-test-main-header class="v2__heading">
              Design this Form
            </div>
            <div>
              <a
                data-test-advanced-link
                href="#advanced"
                class="advanced"
                @click.prevent="toggleAdvanced"
                >{{ advanced ? 'Hide' : 'Show' }} Advanced</a
              >
              <ApolloButton
                data-test-save-exit
                variant="primary"
                @click.stop="saveDetails"
                :disabled="!allFieldsValid"
                >Save and Exit</ApolloButton
              >
            </div>
          </div>
          <div class="modal-body">
            <div class="bb-container modal-container">
              <aside class="bb-aside" style="width: 20%">
                <BBForm>
                  <div
                    data-test-field
                    v-for="field in fieldsComputed"
                    :key="field.id"
                  >
                    <hr v-if="field.type === 'divider'" />
                    <BBFormItem
                      v-if="field.type !== 'divider'"
                      :key="field.key"
                    >
                      <label data-test-field-label>{{ field.label }}</label>

                      <ApolloInput
                        data-test-field-number-input
                        type="number"
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'number'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloInput
                        data-test-field-text-input
                        type="text"
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'text'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloInput
                        data-test-field-textarea-input
                        multiline
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'long-text'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />

                      <ApolloSelect
                        data-test-field-select
                        v-model="formFields[field.key]"
                        :placeholder="field.placeholder"
                        v-if="field.type === 'font-family'"
                        style="width: 100%"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                        value-key="value"
                        :choices="fontChoices"
                      />

                      <ApolloInputFile
                        data-test-field-upload-image
                        :ref="fields.key"
                        accept="image/*"
                        :data="{ key: field.key }"
                        :http-request="changeLogo"
                        v-if="field.type === 'image'"
                      >
                        <ApolloButton
                          data-test-field-upload-image-button
                          size="sm"
                          variant="secondary"
                          >Change Image</ApolloButton
                        >
                      </ApolloInputFile>

                      <ApolloInputColor
                        data-test-field-color-picker
                        size="medium"
                        show-alpha
                        v-model="formFields[field.key]"
                        v-if="field.type === 'color'"
                        @change="validateField($event, field)"
                        :error="fieldErrors[field.key]"
                      />
                      <div
                        data-test-helper-text
                        class="display-caption subdued"
                      >
                        {{ field.helper }}
                      </div>
                    </BBFormItem>
                  </div>
                </BBForm>
              </aside>
              <main class="bb-main">
                <div data-test-preview-heading class="heading">Preview</div>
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
                    data-test-preview-iframe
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
import { getTemplateFormPreview, uploadImageForm, updateForm } from '@/api';
import Fonts from '@/values/fonts';

export default {
  props: ['form', 'template'],
  data() {
    return {
      advanced: false,
      settings: {
        template: {
          id: this.template.id,
        },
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

    const settings = this.form.settings;
    if (this.form.settings && settings.template) {
      const keys = Object.keys(settings.template);
      // eslint-disable-next-line
      for (let i = keys.length - 1; i >= 0; i--) {
        this.formFields = {
          ...this.formFields,
          [keys[i]]: settings.template[keys[i]],
        };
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
    closeModal() {
      EventBus.$emit('close_edit');
    },
    saveDetails() {
      const payload = {
        settings: {
          template: this.formFields,
        },
      };
      payload.settings.template.id = this.template.id;

      updateForm(this.form.id, payload)
        .then(() => {
          EventBus.$emit('form:refresh');
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPreview() {
      const payload = {
        form_uuid: this.form.uuid,
        template_id: this.template.id,
      };
      getTemplateFormPreview(payload)
        .then((response) => {
          this.$nextTick(() => {
            const modifiedResponse = response.html.replaceAll(
              'https://assets.brandbot.com/forms',
              `${process.env.VUE_APP_FORMS_BASE_URL}/assets`
            );
            const iframe = document.getElementById('iframe');
            iframe?.contentWindow.document.open();
            iframe?.contentWindow.document.write(modifiedResponse);
            iframe?.contentWindow.document.close();
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fieldEdited: _.debounce(function customFunction() {
      const payload = {
        settings: {
          template: this.formFields,
        },
      };
      payload.settings.template.id = this.template.id;

      updateForm(this.form.id, payload)
        .then(() => {
          this.fetchPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }, 200),
    changeLogo(payload) {
      const key = payload.data.key;

      const formData = new FormData();
      formData.append('image_file', payload.file, payload.file.name);
      formData.append('key', key);
      formData.append('form_id', this.form.id);

      uploadImageForm(formData)
        .then((response) => {
          this.formFields[key] = response.url;
          EventBus.$emit('form:refresh');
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
</style>
