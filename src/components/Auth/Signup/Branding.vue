<template>
  <BbCard class="bb-card">
    <h1>Style your brand</h1>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label>Logo</label>
        <ApolloInputFile
          ref="logo"
          accept="image/*"
          list-type="picture"
          :http-request="uploadLogo"
          @change="($event) => validateField($event, 'logo')"
          :error="fieldErrors.logo"
        >
          <ApolloButton
            size="sm"
            variant="primary"
            :loading="loading"
            :disabled="branding.logo"
            >{{ branding.logo ? 'Uploaded!' : 'Upload a Logo' }}</ApolloButton
          >
        </ApolloInputFile>
      </BBFormItem>
      <BBFormItem>
        <label>Choose your most used color</label>
        <div>
          <ApolloInputColor
            v-model="branding.color"
            @change="($event) => validateField($event, 'color')"
            :error="fieldErrors.color"
          />
        </div>
        <div class="display-caption subdued">
          This will be used for buttons and headers
        </div>
      </BBFormItem>
      <BBFormItem>
        <label>Choose your font</label>
        <div>
          <ApolloSelect
            v-model="branding.font"
            filterable
            :choices="fontsChoices"
            placeholder="Select a font"
            style="width: 100%"
            @change="($event) => validateField($event, 'font')"
            :error="fieldErrors.font"
          />
        </div>
        <div class="display-caption subdued">This will be used for headers</div>
      </BBFormItem>
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton
          variant="primary"
          @click.stop="saveBranding"
          :loading="loading"
          :disabled="!allFieldsValid"
          >Finish</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import fonts from '@/values/fonts';

export default {
  computed: {
    fontsChoices() {
      return fonts.map((font) => ({
        label: font.label,
        value: font.value,
      }));
    },
    allFieldsValid() {
      for (const key in this.rules) {
        const rules = this.rules[key];
        const value = this.branding[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  data() {
    return {
      loading: false,
      fonts,
      branding: {
        font: null,
        color: null,
        logo: false,
      },
      rules: {
        font: [
          {
            message: 'Please select a font',
            validator: (value) => {
              return value && value.length > 0;
            },
          },
        ],
        logo: [
          {
            message: 'Please upload a logo',
            validator: (value) => {
              return !!value;
            },
          },
        ],
        color: [
          {
            message: 'Please select a color',
            validator: (value) => {
              return value && value.length > 0;
            },
          },
        ],
      },
      fieldErrors: {
        font: '',
        color: '',
        logo: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    saveBranding() {
      this.loading = true;

      const payload = {
        primary_color: this.branding.color,
        header_font_family: this.branding.font,
      };
      api
        .saveBrandingMetadata(payload)
        .then(() => {
          this.loading = false;
          this.$store.dispatch('refreshUser').then(() => {
            EventBus.$emit('signup.branding.done');
          });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },
    uploadLogo(payload) {
      const formData = new FormData();
      formData.append('type', 'image');
      formData.append('logo_file', payload.file);

      this.loading = true;
      api
        .saveBrandingLogo(formData)
        .then(() => {
          this.$message({ type: 'success', message: 'Logo uploaded!' });
          this.branding.logo = true;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
