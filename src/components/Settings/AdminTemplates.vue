<template>
  <div>
    <BbCard class="bb-card">
      <div class="v2__heading">Affiliates</div>
      <ApolloButton variant="primary" @click="addTemplates"
        >Add Studio Grow Templates</ApolloButton
      >
      <hr />
      <BBForm>
        <BBFormItem>
          <ApolloSelect
            v-model="affiliate"
            placeholder="Pick an Affiliate"
            :choices="affiliateChoices"
            style="width: 100%"
          />
          <ApolloButton
            variant="primary"
            class="space_left"
            @click="markAffiliate"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard class="bb-card">
      <div class="v2__heading">New Template</div>
      <form @submit.prevent>
        <div class="form-group">
          <label>Email Type</label>
          <ApolloSelect
            v-model="type"
            :choices="typeChoices"
            placeholder="Pick a type"
          />
        </div>

        <div class="form-group">
          <label>Scheduled or Auto</label>
          <ApolloSelect
            v-model="mode"
            :choices="modeChoices"
            placeholder="Pick a type"
          />
        </div>

        <div class="form-group">
          <label>Purpose</label>
          <ApolloFilterableSelect
            v-model="purpose"
            :choices="purposeChoices"
            placeholder="Pick a purpose"
            value-key="id"
            creatable
            create-label="Add this as a new purpose"
            @create="addPurpose"
          />
        </div>

        <div class="form-group">
          <label>Suite</label>
          <ApolloFilterableSelect
            v-model="suite"
            :choices="suiteChoices"
            placeholder="Pick a suite"
            value-key="id"
            creatable
            create-label="Add this as a new suite"
            @create="addSuite"
          />
        </div>

        <div class="form-group">
          <label>Name</label>
          <input
            type="text"
            v-model.trim="name"
            placeholder="Name"
            class="form-control"
            required="required"
          />
        </div>

        <div class="form-group">
          <label>Subject</label>
          <input
            type="text"
            v-model.trim="subject"
            placeholder="Subject"
            class="form-control"
          />
        </div>

        <div class="form-group">
          <label>Pre Header</label>
          <input
            type="text"
            v-model.trim="pre_header"
            placeholder="Pre Header Text"
            class="form-control"
          />
        </div>

        <div class="form-group">
          <label>MJML</label>
          <textarea
            v-model="mjml"
            class="form-control"
            placeholder="MJML"
            required="required"
          ></textarea>
          <pre class="small" v-if="response && response.message">{{
            response.message
          }}</pre>
        </div>

        <button
          type="button"
          class="xpl-button xpl-button--primary"
          :disabled="!purpose || !suite || !name || !mjml_clean"
          @click="save"
        >
          Save
        </button>
      </form>
    </BbCard>

    <BbCard class="bb-card" data-test-table>
      <div class="v2__heading">Templates</div>
      <BrandbotTable :data="email_templates" style="width: 100%">
        <BrandbotTableColumn prop="id" label="ID" width="60px" />
        <BrandbotTableColumn prop="type" label="Type" width="100px" />
        <BrandbotTableColumn prop="mode" label="Mode" width="100px" />
        <BrandbotTableColumn prop="name" label="Name" width="300px" />
        <BrandbotTableColumn
          prop="pre_header_text"
          label="Pre-Header Text"
          width="200px"
        />
        <BrandbotTableColumn prop="subject" label="Subject" width="200px" />
        <BrandbotTableColumn label="Operations" width="150px">
          <template #default="scope">
            <ApolloButton
              variant="subtle"
              size="sm"
              @click="editTemplate(scope.row)"
              >Edit</ApolloButton
            >
            <ApolloButton
              variant="subtle"
              style="color: red"
              size="sm"
              @click="deleteTemplate(scope.row.id)"
              >Delete</ApolloButton
            >
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
    </BbCard>
    <EmailTemplateModal v-if="email_template" :templateProp="email_template" />
  </div>
</template>

<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import _ from 'lodash';
import EmailTemplateModal from './EmailTemplateModal.vue';

export default {
  components: {
    EmailTemplateModal,
  },
  computed: {
    affiliateChoices() {
      return [{ label: 'Studio Grow', value: 'Studio Grow' }];
    },
    typeChoices() {
      return [
        { label: 'full', value: 'full' },
        { label: 'rich', value: 'rich' },
      ];
    },
    modeChoices() {
      return [
        { label: 'scheduled', value: 'scheduled' },
        { label: 'auto', value: 'auto' },
      ];
    },
    purposeChoices() {
      return this.purposes.map((p) => ({ label: p.name, value: p }));
    },
    suiteChoices() {
      return this.suites.map((s) => ({ label: s.name, value: s }));
    },
  },
  data() {
    return {
      mode: null,
      type: null,
      purpose: null,
      purposes: [],
      suite: null,
      suites: [],
      name: '',
      mjml: '',
      mjml_clean: null,
      subject: '',
      pre_header: '',
      response: '',
      affiliate: '',
      email_templates: [],
      email_template: null,
    };
  },
  mounted() {
    EventBus.$on('edit_template.close', () => {
      this.email_template = null;
    });
  },
  created() {
    this.fetchPurposes();
    this.fetchSuites();
    this.fetchEmailTemplates();
  },
  watch: {
    mjml: _.debounce(function mjmlEdited() {
      this.mjmlEdited();
    }, 500),
  },
  methods: {
    editTemplate(row) {
      this.email_template = row;
    },
    deleteTemplate() {
      this.$message({ type: 'error', message: 'Not available.' });
    },
    markAffiliate() {
      api
        .markAsAffiliate({
          affiliate: this.affiliate,
        })
        .then((response) => {
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchEmailTemplates() {
      api
        .getAllEmailTemplates()
        .then((response) => {
          this.email_templates = response.templates;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    mjmlEdited() {
      if (this.type === 'rich') {
        this.mjml_clean = true;
        return;
      }

      if (this.mjml && this.mjml.length) {
        api
          .convertMJMLtoJSON({ payload: `${this.mjml}` })
          .then((response) => {
            this.response = response;
            this.mjml_clean = response;
          })
          .catch((err) => {
            this.response = err?.response?.data;
          });
      } else {
        this.response = '';
        this.mjml_clean = null;
      }
    },
    addTemplates() {
      api
        .addTemplates()
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPurposes() {
      api
        .templatePurposes()
        .then((response) => {
          this.purposes = response.purposes;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchSuites() {
      api
        .templateSuites()
        .then((response) => {
          this.suites = response.suites;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addPurpose(tag) {
      const payload = {
        action: 'purpose',
        name: tag,
      };

      api
        .newEmailTemplate(payload)
        .then((response) => {
          this.purpose = response.model;
          this.purposes.push(response.model);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addSuite(tag) {
      const payload = {
        action: 'suite',
        name: tag,
      };

      api
        .newEmailTemplate(payload)
        .then((response) => {
          this.suite = response.model;
          this.suites.push(response.model);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    save(event) {
      const target = event.srcElement;

      target.disabled = true;

      if (!this.mjml_clean && !this.mjml_clean.mjml) {
        return;
      }

      if (!this.purpose || !this.purpose.id) {
        return;
      }

      const payload = {
        action: 'template',
        type: this.type,
        mode: this.mode,
        email_purpose_id: this.purpose.id,
        email_suite_id: this.suite.id,
        name: this.name,
        subject: this.subject,
        pre_header: this.pre_header,
      };

      if (this.type === 'full') {
        payload.mjml = JSON.stringify(this.mjml_clean.mjml);
      } else {
        payload.mjml = JSON.stringify(this.mjml);
      }

      api
        .newEmailTemplate(payload)
        .then(() => {
          this.$message({ type: 'success', message: 'Saved' });
          target.disabled = false;
          this.name = '';
          this.subject = '';
          this.pre_header = '';
          this.mjml = '';
        })
        .catch((err) => {
          target.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}

.v2__heading {
  margin-bottom: 2rem;
}

.space_left {
  margin-left: 1rem;
}
</style>
