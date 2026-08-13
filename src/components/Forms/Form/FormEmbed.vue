<template>
  <div>
    <div
      data-test-main-header
      class="display-medium"
      style="margin-bottom: 2rem"
    >
      {{ isWaiver ? 'Waiver Embed Code' : 'Form Embed Code' }}
    </div>
    <BbCard class="bb-card" v-loading="embedLoading">
      <template v-if="!embedLoading">
        <CustomAlert
          v-if="isArchived"
          :title="`This ${
            isWaiver ? 'waiver' : 'form'
          } can't be embedded because it's archived.`"
          :description="`Unarchive the ${
            isWaiver ? 'waiver' : 'form'
          } to enable embedding.`"
          type="error"
          show-icon
        />
        <CustomAlert
          v-else-if="!getFormUUID"
          title="Unable to get default form UUID"
          :description="`If this is an HQ synced ${
            isWaiver ? 'waiver' : 'form'
          }, please make sure the ${
            isWaiver ? 'waiver' : 'form'
          } is synced to at least one child account`"
          type="error"
          show-icon
        />

        <div class="bb-row" v-else-if="!isArchived">
          <div class="bb-col" style="width: 45.83%">
            <BBForm>
              <BBFormItem>
                <ApolloInput
                  data-test-text-preview
                  multiline
                  v-model="previewCode"
                  readonly
                />
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  data-test-copy-button
                  variant="secondary"
                  size="sm"
                  @click.stop="copyGeneratedCode"
                  :disabled="isDisabled"
                  >Copy Code</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </div>
          <div class="bb-col" style="width: 45.83%; margin-left: 4.17%">
            <div data-test-preview-header class="small text-muted">Preview</div>
            <h1 v-if="isStagingAndVendorSyncOn" style="color: red">
              You are in Developer mode
            </h1>
            <div
              data-test-genertated-preview
              id="embed_preview"
              v-html="previewCode"
            ></div>
          </div>
        </div>
      </template>
    </BbCard>

    <div
      id="form-embed-content"
      ref="embedContent"
      style="display: none"
      v-if="getFormUUID && !isArchived"
    >
      <form
        ref="embedForm"
        method="post"
        :action="`${getFormServiceURL}/answers`"
        onsubmit="onXplFormSubmit(event)"
        :name="getFormUUID"
        id="bb_form"
      >
        <div id="alert"></div>
        <div class="form-group" v-if="$store.getters.isHQ">
          <label for="bb_uuid">Select your location</label>
          <select
            name="uuid"
            id="bb_uuid"
            placeholder="Select form"
            class="form-control"
            onchange="onXplFormLocationChange(this)"
            :disabled="isDisabled"
          >
            <option v-for="option of HqSyncedForms" :value="option.uuid">
              {{ option.name }}
            </option>
          </select>
        </div>
        <input
          v-else
          type="hidden"
          name="uuid"
          id="bb_uuid"
          style="display: none"
          :value="this.form.uuid"
          :disabled="isDisabled"
        />
        <template v-for="field of getInjectableFields">
          <!-- all the fields -->
          <div
            class="form-group"
            v-if="
              ['text', 'email', 'tel', 'password'].includes(field.type) &&
              !field.id.includes('utm')
            "
          >
            <label :for="`bb_${field.id}`"> {{ field.label }} </label>
            <div>
              <select
                v-if="field.id === 'referral_source'"
                :id="`bb_${field.id}`"
                name="referral_source"
                :disabled="isDisabled"
              >
                <option v-for="rt of referral_types" :value="rt">
                  {{ rt }}
                </option>
              </select>
              <input
                v-else
                class="form-control"
                :type="field.type"
                :name="field.id"
                :id="`bb_${field.id}`"
                :placeholder="field.label"
                :required="field.required"
                :disabled="isDisabled"
              />
            </div>
          </div>

          <!-- multi-select fields -->
          <template v-if="field.type === 'multi' && field.options">
            <!-- T & C checkboxes -->
            <div
              v-if="field.id === 'mt_terms_and_service'"
              class="form-group"
              id="bb_mt_terms_and_service_container"
            >
              <label :for="`bb_${field.id}`">{{ field.label }}</label>
              <div v-for="opt of field.options">
                <input
                  :id="`bb_${field.id}`"
                  :name="field.id"
                  type="checkbox"
                  :value="opt.value"
                  required
                  :disabled="isDisabled"
                />
                I agree to electronically signing the
                <a
                  id="terms-link"
                  :href="termsAndServiceUrlsMT.terms_of_service_url"
                  target="_blank"
                  >Terms of Service</a
                >
                and
                <a
                  id="privacy-link"
                  :href="termsAndServiceUrlsMT.privacy_policy_url"
                  target="_blank"
                  >Privacy Policy</a
                >.
              </div>
            </div>
            <!-- MT sms,email consent -->
            <div
              v-else-if="
                ['mt_opt_in_sms', 'mt_opt_in_email'].includes(field.id)
              "
            >
              <label :for="`bb_${field.id}`">{{ field.label }}</label>
              <div v-for="option of field.options">
                <input
                  :id="`bb_${field.id}`"
                  :name="field.id"
                  type="checkbox"
                  :value="option.label"
                  :required="field.required"
                  :disabled="isDisabled"
                />
                {{ option.label }}
              </div>
            </div>

            <!-- custom multi-select checkboxes -->
            <div v-else class="form-group multi-select">
              <label :for="`bb_${field.id}`">{{ field.label }}</label>
              <input
                type="text"
                :id="`bb_${field.id}`"
                :name="field.id"
                :required="field.required"
                style="height: 0; opacity: 0"
                :disabled="isDisabled"
              />
              <div v-for="option of field.options">
                <input
                  type="checkbox"
                  :value="option.label"
                  onchange="XplFormAPI.registerMultiselectInput(this)"
                  :disabled="isDisabled"
                />
                {{ option.label }}
              </div>
            </div>
          </template>

          <!-- dropdown fields -->
          <div
            class="form-group"
            v-if="field.type === 'dropdown' && field.options"
          >
            <label :for="`bb_${field.id}`"> {{ field.label }} </label>
            <div>
              <select
                :name="field.id"
                :id="`bb_${field.id}`"
                :placeholder="`bb_${field.id}`"
                :required="field.required"
                :disabled="isDisabled"
              >
                <option value selected disabled></option>
                <option v-for="option of field.options" :value="option.label">
                  {{ option.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- checkbox fields -->
          <div
            class="form-group"
            v-if="
              field.type === 'checkbox' &&
              (field.id === 'opt_in_email' || field.id === 'opt_in_sms')
            "
          >
            <label :for="`bb_${field.id}`"> {{ field.label }} </label>
            <div>
              <input
                :type="field.type"
                :name="field.id"
                :id="`bb_${field.id}`"
                :placeholder="`bb_${field.id}`"
                :value="field.options[0].label"
                :required="field.required"
                :disabled="isDisabled"
              />
              {{ field.options[0].label }}
            </div>
          </div>

          <!-- birthday field -->
          <div v-if="field.type === 'birthday'" class="form-group">
            <label :for="`bb_${field.id}`">{{ field.label }}</label>
            <table>
              <tr>
                <td>
                  <label for="bb_bday_day">Day</label>
                  <div>
                    <select
                      id="bb_bday_day"
                      name="birthday_day"
                      placeholder="Day"
                      style="
                        focus {
                          border-color: #3597de;
                        }
                      "
                      :required="field.required"
                      :disabled="isDisabled"
                    >
                      <option v-for="day of generateDays()" :value="day">
                        {{ day }}
                      </option>
                    </select>
                  </div>
                </td>
                <td>
                  <label for="bb_bday_month">Month</label>
                  <div>
                    <select
                      id="bb_bday_month"
                      name="birthday_month"
                      placeholder="Month"
                      style="
                        focus {
                          border-color: #3597de;
                        }
                      "
                      :required="field.required"
                      :disabled="isDisabled"
                    >
                      <option
                        v-for="month of generateMonths()"
                        :value="month.value"
                      >
                        {{ month.label }}
                      </option>
                    </select>
                  </div>
                </td>
                <td>
                  <label for="bb_bday_year">Year</label>
                  <div>
                    <select
                      id="bb_bday_year"
                      name="birthday_year"
                      placeholder="Year"
                      style="
                        focus {
                          border-color: #3597de;
                        }
                      "
                      :required="field.required"
                      :disabled="isDisabled"
                    >
                      <option value=""></option>
                      <option v-for="year of generateYears()" :value="year">
                        {{ year }}
                      </option>
                    </select>
                  </div>
                </td>
              </tr>
            </table>
          </div>

          <!-- country -->
          <div v-if="field.id === 'country'" class="form-group">
            <label :for="`bb_${field.id}`">{{ field.label }}</label>
            <div>
              <select
                :id="`bb_${field.id}`"
                :placeholder="`bb_${field.id}`"
                :name="field.id"
                :disabled="isDisabled"
              >
                <option v-for="country of getCountries" :value="country.value">
                  {{ country.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- rating -->
          <div v-if="field.type === 'rating'" class="form-group">
            <label :for="`bb_${field.id}`">{{ field.label }}</label>
            <table>
              <tr>
                <td>{{ field.low }}</td>
                <td v-for="(_, index) in Array(5).fill(1)">
                  <input
                    type="radio"
                    :id="`bb_${field.id}`"
                    :name="field.id"
                    :value="index + 1"
                    :required="field.required"
                    :disabled="isDisabled"
                  />
                  {{ index + 1 }}
                </td>
                <td>{{ field.high }}</td>
              </tr>
            </table>
          </div>
        </template>
        <!-- Waiver signature field -->
        <div
          v-if="
            isWaiver && form.settings && form.settings.signature !== undefined
          "
          class="form-group"
        >
          <div
            v-if="form.settings.liability_waiver"
            class="bb-waiver-content"
            v-html="form.settings.liability_waiver"
          ></div>
          <template v-if="form.settings.signature">
            <label for="bb_signature">Liability Waiver</label><br />

            <label for="bb_signature">Please Sign Below</label>
            <div style="margin-bottom: 8px">
              <div
                style="
                  border: 1px solid #ddd;
                  border-radius: 4px;
                  background: #fff;
                  cursor: crosshair;
                  width: 100%;
                  overflow: hidden;
                "
              >
                <canvas
                  id="bb_signature_canvas"
                  name="signature"
                  width="400"
                  height="150"
                  style="
                    display: block;
                    width: 100%;
                    height: 150px;
                    touch-action: none;
                  "
                ></canvas>
              </div>
              <div
                style="
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                "
              >
                <button
                  type="button"
                  id="bb_signature_clear"
                  style="
                    padding: 4px 12px;
                    font-size: 12px;
                    border: 1px solid #ddd;
                    border-radius: 4px;
                    cursor: pointer;
                  "
                  onclick="clearSignature()"
                  :disabled="isDisabled"
                >
                  Undo
                </button>
              </div>
            </div>
          </template>
          <template v-else>
            <div class="form-group">
              <label
                for="bb_signature_checkbox"
                style="display: flex; align-items: center; cursor: pointer"
              >
                <input
                  type="checkbox"
                  id="bb_signature_checkbox"
                  name="signature"
                  value="1"
                  required
                  :disabled="isDisabled"
                  style="margin-right: 8px"
                />
                <span>I agree to the terms and conditions</span>
              </label>
            </div>
          </template>
        </div>
        <!-- Electronic signature legal disclaimer -->
        <div
          v-if="isWaiver"
          class="form-group"
          style="
            background-color: #f5f5f5;
            padding: 15px;
            border-radius: 4px;
            margin-bottom: 20px;
            font-size: 10px;
            color: #666;
            line-height: 1.6;
          "
        >
          <p style="margin: 0">
            By clicking/tapping/touching/selecting or otherwise interacting with
            the "Submit" button below, you are consenting to signing this
            Document electronically. You agree your electronic signature
            ("E-Signature") is the legal equivalent of your manual signature on
            this Document. You consent to be legally bound by this Document's
            agreement(s), acknowledgement(s), policy(ies), disclosure(s),
            consent term(s) and condition(s). You consent to be legally bound by
            Xplor’s terms of service, available at
            https://www.xplortechnologies.com/brandbot-subscription-terms-of-service/.
            You agree that no certification authority or other third party
            verification is necessary to validate your E-Signature and that the
            lack of such certification or third party verification will not in
            any way affect the enforceability of your E-Signature. You may
            request a paper version of an electronic record by writing to us. We
            reserve the right to charge a reasonable fee for the production and
            mailing of a paper version of the record. Your current valid email
            is required for all communications.
          </p>
        </div>
        <!-- Electronic signature consent -->
        <div v-if="isWaiver" class="form-group">
          <label
            style="display: flex; align-items: flex-start; cursor: pointer"
          >
            <input
              type="checkbox"
              id="bb_esignature_consent"
              name="esignature_consent"
              value="1"
              required
              :disabled="isDisabled"
              style="margin-right: 8px; margin-top: 3px; flex-shrink: 0"
            />
            <span style="font-size: 12px; font-weight: 400">
              I agree to electronically signing under Xplor's Terms of Service
              and Privacy Policy available at
              <a
                href="https://www.xplortechnologies.com/brandbot-subscription-terms-of-service/"
                target="_blank"
                style="color: #0066cc; text-decoration: underline"
                >Terms of Service.</a
              >
            </span>
          </label>
        </div>
        <div class="form-group">
          <button
            type="submit"
            class="btn"
            id="bb_submit"
            :style="`background-color: ${this.form.settings.template.btn_color}; border-color: ${this.form.settings.template.btn_color}; color: white;`"
            :disabled="isDisabled"
          >
            {{ this.form.settings.template.btn_text }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
<script>
// eslint-disable-next-line no-unused-vars
import countries from '@/components/Auth/countries.json';
import { getMindbodyReferralTypes, HqSyncMgmt } from '@/api';
import axios from 'axios';
import { enviromentVariables } from '@/values/enviromentValues';
import { getEmbedInlineScript } from './formEmbedInlineScript';

export default {
  props: ['form'],
  data() {
    return {
      referral_types: [],
      termsAndServiceUrlsMT: {
        terms_of_service_url: '',
        privacy_policy_url: '',
      },
      embedLoading: false,
      formFields: [],
      previewCode: '',
      apiEnvV2: process.env.NODE_ENV === 'production' ? 'prd' : 'dev',
      HqSyncedForms: [],
    };
  },
  created() {
    this.formFields = this.form.fields || [];
  },
  mounted() {
    if (this.isArchived) {
      this.embedLoading = false;
      return;
    }
    this.formEmbedInit().then(() => {
      this.$nextTick(() => {
        this.previewCode = this.generateEmbedCode();
        this.initPreviewSignature();
      });
    });
  },
  updated() {
    this.$nextTick(() => {
      this.initPreviewSignature();
    });
  },
  computed: {
    isStagingAndVendorSyncOn() {
      if (this.$store.getters.currentUserActiveVendor === 'marianatek') {
        return (
          enviromentVariables.apiUrl === 'staging' &&
          this.form.settings.sync.active
        );
      }
      return false;
    },
    getCountries() {
      return countries;
    },
    getInjectableFields() {
      return this.formFields
        .filter((field) => field.include)
        .sort((fieldOne, fieldTwo) => fieldOne.order - fieldTwo.order);
    },
    getFormServiceURL() {
      return `https://api.${this.apiEnvV2}.xplorcs.com/forms-v2/forms`;
    },
    getFormUUID() {
      /**
       * HQ forms are supposed to be placeholder forms, and we don't really want to use them.
       * So in case of HQ, we will use the first child account form by default.
       */
      if (this.$store.getters.isHQ) {
        const [account] = this.HqSyncedForms;
        return account?.uuid;
      }

      // otherwise, we will use the original form uuid
      return this.form.uuid;
    },
    isDisabled() {
      return this.form.deleted_at;
    },
    isArchived() {
      return !!this.form.deleted_at;
    },
    isWaiver() {
      return !!this.form.waiver;
    },
  },
  methods: {
    async formEmbedInit() {
      this.embedLoading = true;
      const asyncTasks = [];
      if (this.$store.getters.currentUserActiveVendor === 'mindbody')
        asyncTasks.push(this.fetchReferralTypes());

      if (
        this.$store.getters.currentUserActiveVendor === 'marianatek' &&
        this.form.settings.sync.active
      )
        asyncTasks.push(this.fetchTermsandServiceUrlsMT());

      if (this.$store.getters.isHQ) asyncTasks.push(this.getHqSyncedForms());
      await Promise.all(asyncTasks);
      this.embedLoading = false;
    },
    generateDays() {
      return [
        '',
        '01',
        '02',
        '03',
        '04',
        '05',
        '06',
        '07',
        '08',
        '09',
        '10',
        '11',
        '12',
        '13',
        '14',
        '15',
        '16',
        '17',
        '18',
        '19',
        '20',
        '21',
        '22',
        '23',
        '24',
        '25',
        '26',
        '27',
        '28',
        '29',
        '30',
        '31',
      ];
    },
    generateMonths() {
      return [
        { label: '', value: '' },
        { label: 'January', value: '01' },
        { label: 'February', value: '02' },
        { label: 'March', value: '03' },
        { label: 'April', value: '04' },
        { label: 'May', value: '05' },
        { label: 'June', value: '06' },
        { label: 'July', value: '07' },
        { label: 'August', value: '08' },
        { label: 'September', value: '09' },
        { label: 'October', value: '10' },
        { label: 'November', value: '11' },
        { label: 'December', value: '12' },
      ];
    },
    generateYears() {
      const currentYear = new Date().getFullYear();
      const years = [];
      for (let i = 0; i < 100; i += 1) {
        years.push(currentYear - i);
      }
      return years;
    },
    generateEmbedCode() {
      const formEl = this.$refs.embedForm;
      if (!formEl) return '';

      const scriptSrc = `https://forms.${this.apiEnvV2}.xplorcs.com/assets/embed/xpl-form-api.js`;
      const linkHref = `https://forms.${this.apiEnvV2}.xplorcs.com/assets/embed/embed.css`;
      const formHtml = formEl.outerHTML.replaceAll(
        /data-v-\w+=""|<!---->/g,
        ''
      );
      const inlineScript = getEmbedInlineScript(
        this.getFormServiceURL,
        this.getFormUUID
      );

      const scriptClose = '<' + '/script>';
      const fullHtml = [
        `<script type="application/javascript" src="${scriptSrc}">${scriptClose}`,
        `<link href="${linkHref}" rel="stylesheet" type="text/css" />`,
        formHtml,
        `<script type="module" defer>${inlineScript}${scriptClose}`,
      ].join('\n');

      return (
        '<!-- Begin Connect Signup Form -->\n' +
        fullHtml +
        '\n<!-- Ending Connect Signup Form -->'
      );
    },
    copyGeneratedCode() {
      this.$copyText(this.generateEmbedCode()).then(() => {
        this.$message({ type: 'success', message: 'Copied!' });
      });
    },
    initPreviewSignature() {
      const previewContainer = document.getElementById('embed_preview');
      if (!previewContainer) return;

      const canvas = previewContainer.querySelector('#bb_signature_canvas');
      if (!canvas) return;

      if (canvas.dataset.initialized) return;
      canvas.dataset.initialized = 'true';

      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let isDrawing = false;
      let lastX = 0;
      let lastY = 0;

      const getCoordinates = (e) => {
        const rect = canvas.getBoundingClientRect();
        const displayWidth = rect.width;
        const displayHeight = rect.height;
        const internalWidth = canvas.width;
        const internalHeight = canvas.height;
        const scaleX = internalWidth / displayWidth;
        const scaleY = internalHeight / displayHeight;

        let clientX, clientY;
        if (e.touches && e.touches.length > 0) {
          clientX = e.touches[0].clientX;
          clientY = e.touches[0].clientY;
        } else {
          clientX = e.clientX;
          clientY = e.clientY;
        }

        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;

        return {
          x: Math.max(0, Math.min(x, internalWidth)),
          y: Math.max(0, Math.min(y, internalHeight)),
        };
      };

      const startDrawing = (e) => {
        e.preventDefault();
        isDrawing = true;
        const coords = getCoordinates(e);
        lastX = coords.x;
        lastY = coords.y;
      };

      const draw = (e) => {
        if (!isDrawing) return;
        e.preventDefault();
        const coords = getCoordinates(e);
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(coords.x, coords.y);
        ctx.stroke();
        lastX = coords.x;
        lastY = coords.y;
      };

      const stopDrawing = (e) => {
        e.preventDefault();
        isDrawing = false;
      };

      const clearBtn = previewContainer.querySelector('#bb_signature_clear');
      if (clearBtn) {
        clearBtn.onclick = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        };
      }

      canvas.addEventListener('mousedown', startDrawing);
      canvas.addEventListener('mousemove', draw);
      canvas.addEventListener('mouseup', stopDrawing);
      canvas.addEventListener('mouseout', stopDrawing);
      canvas.addEventListener('touchstart', startDrawing);
      canvas.addEventListener('touchmove', draw);
      canvas.addEventListener('touchend', stopDrawing);
    },
    async fetchReferralTypes() {
      try {
        const response = await getMindbodyReferralTypes();
        this.referral_types = response.types;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchTermsandServiceUrlsMT() {
      const enviroment =
        enviromentVariables.apiUrl === 'staging' ? 'staging-api' : 'api';
      try {
        const accountId = this.$store.getters.accountContextId;
        const response = await axios.get(
          `https://${enviroment}.brandbot.cloud/vendor/marianatek/accounts/${accountId}/terms_and_service`
        ); //eslint-disable-line
        this.termsAndServiceUrlsMT = response.data;
      } catch {
        this.$message({
          type: 'error',
          message: 'Terms of Service and Privacy Policy failed to load',
        });
      }
    },
    async getHqSyncedForms() {
      const { accounts } = await HqSyncMgmt.childAccounts(this.form.id, {
        page: 1,
        per_page: 500,
      });
      this.HqSyncedForms = accounts.data
        .filter((account) => account.form_uuid)
        .map((account) => ({
          name: account.account_name,
          uuid: account.form_uuid,
        }));
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}

.bb-card {
  font-size: 1rem;
}

.section {
  margin-bottom: 2rem;
}
</style>
