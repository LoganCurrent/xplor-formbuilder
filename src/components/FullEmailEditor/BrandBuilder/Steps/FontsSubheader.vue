<template>
  <div class="fonts">
    <div class="sidebar">
      <h2>Supporting Headers</h2>
      <form @submit.prevent v-if="metadata">
        <div class="form-group">
          <label>Supporting Header Font</label>
          <FontFamilySelector
            v-model="subheader_font_family"
            @input="attributeEdited"
          />
        </div>

        <ApolloInputColor
          v-model="subheader_color.hex"
          @change="attributeEdited"
          label="Supporting Header Color"
        />

        <a class="text-muted" href="#" @click="see_more = !see_more"
          >{{ see_more ? 'Less' : 'More' }} Options
          <ApolloIcon icon="chevron-down" />
        </a>

        <div v-if="see_more" style="width: 100%">
          <div class="form-group">
            <label>Transform</label>
            <TextTransformSelector
              v-model="metadata.subheader_text_transform"
              @input="attributeEdited"
            />
          </div>

          <div class="form-group">
            <label>Letter Spacing</label>
            <LetterSpacingSelector
              v-model="metadata.subheader_letter_spacing"
              @input="attributeEdited"
            />
          </div>
        </div>

        <button class="xpl-button xpl-button--primary" @click.stop="nextStep">
          Next
        </button>
      </form>
    </div>
    <div class="preview">
      <div class="alert">
        <div class="illustration">
          <ApolloIcon icon="circle-check-1" />
        </div>
        <div>
          <h1>This is a preview of your selections.</h1>
          <p>
            You are setting the defaults for this account. These defaults can be
            changed at any time. Also every element in every email can be styled
            specifically for that email.
          </p>
        </div>
      </div>

      <div class="branding_preview" v-html="preview_html"></div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import _ from 'lodash';
import Fonts from '@/values/fonts';
import {
  FontFamilySelector,
  LetterSpacingSelector,
  TextTransformSelector,
} from '@/components/EditorTools';

export default {
  components: {
    FontFamilySelector,
    LetterSpacingSelector,
    TextTransformSelector,
  },
  data() {
    return {
      see_more: false,
      preview_html: null,
      subheader_color: {
        hex: null,
      },
      subheader_font_family: null,
      metadata: null,
      available_fonts: Fonts,
    };
  },
  created() {
    this.fetchBrandingPreview();
  },
  methods: {
    nextStep() {
      EventBus.$emit('brand_builder.move_to', 'fonts_body');
    },
    attributeEdited: _.debounce(function customFunction() {
      const payload = {
        subtitle_color: this.subheader_color.hex,
        subheader_text_transform: this.metadata.subheader_text_transform,
        subheader_letter_spacing: this.metadata.subheader_letter_spacing,
        subtitle_font_family: this.subheader_font_family.value,
      };

      api
        .saveBrandingMetadata(payload)
        .then(() => {
          this.fetchBrandingPreview();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }, 300),
    fetchBrandingPreview() {
      api
        .getBrandingPreview()
        .then((response) => {
          this.preview_html = response.preview_html;
          this.metadata = response.metadata;

          this.subheader_color.hex = this.metadata.subtitle_color;

          this.$nextTick(() => {
            this.subheader_font_family =
              this.available_fonts.filter(
                (f) => f.value === response.metadata.subtitle_font_family
              )[0] || Fonts[0];
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.vc-sketch {
  position: absolute;
  z-index: 100;
}

.fonts {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  width: 100vw;
  height: calc(100vh - 3.5rem);
  padding-left: 20rem;
  background-color: rgb(243, 247, 249);
}

.fonts h2 {
  font-size: 1rem;
  font-weight: 700;
  color: #1d364b;
  margin-bottom: 0.5rem;
}

.sidebar {
  position: fixed;
  left: 0;
  min-width: 20rem;
  width: 20rem;
  background-color: white;
  padding: 1rem;
  height: calc(100% - 3.5rem);
}

.sidebar form {
  width: 100%;
  height: calc(100% - 3.5rem);
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
}

.sidebar form .form-group {
  width: 100%;
}

.sidebar form button {
  margin-top: auto;
}

.preview {
  flex: 75%;
  padding: 1rem;
  background-color: rgb(243, 247, 249);
  height: 100%;
}

.preview .alert {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  border-radius: 0;
  padding-right: 1rem;
  padding-left: 1rem;
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
  background-color: rgb(255, 255, 255);
}

.preview .alert h1 {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(97, 112, 128);
  margin-bottom: 0;
}

.preview .alert p {
  font-size: 0.75rem;
  line-height: 1rem;
  color: rgb(29, 54, 75);
  margin: 0;
}

.preview .alert .illustration {
  flex-grow: 0;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgb(217, 231, 240);
  width: 2rem;
  max-width: 2rem;
  height: 2rem;
  max-height: 2rem;
  border-radius: 99rem;
  color: white;
  margin-right: 1rem;
}

input[readonly] {
  background-color: white;
}

.input-group {
  z-index: 0;
}

.input-group input {
  cursor: pointer;
}

.input-group-addon {
  padding: 0.25rem 0.5rem;
  padding-right: 0;
}

a.text-muted {
  font-size: 0.875rem;
  color: #848f99;
  margin-bottom: 1rem;
}

.branding_preview {
  pointer-events: none;
  margin-left: -1rem;
  margin-right: -1rem;
}
</style>
