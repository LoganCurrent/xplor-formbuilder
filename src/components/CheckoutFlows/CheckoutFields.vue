<template>
  <div>
    <BbCard v-loading="fieldsLoading">
      <div class="bb-row">
        <div class="bb-col" style="width: 83.33%">
          <div class="display-small" style="margin-bottom: 2rem">
            Registration Fields
          </div>
        </div>
        <div class="bb-col" style="width: 16.67%" align="right">
          <ApolloButton
            variant="secondary"
            @click.stop="fetchRequiredFields(true)"
            :disabled="isDisabled"
            >Refresh Fields</ApolloButton
          >
        </div>
      </div>

      <BrandbotTable :data="fields">
        <BrandbotTableColumn prop="name" label="Field" />
        <BrandbotTableColumn label="Status">
          <template #default="scope">
            <div v-if="scope.row.required">Required</div>
            <div v-else>
              <ApolloSelect
                v-model="scope.row.show"
                :choices="showChoices"
                style="min-width: 190px"
              />
            </div>
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>

      <BBForm style="margin-top: 2rem">
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click="saveFields"
            :loading="fieldsSaving"
            :disabled="isDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

export default {
  components: {
    BrandbotTable,
    BrandbotTableColumn,
  },
  props: ['checkoutflow'],
  data() {
    return {
      fieldsSaving: false,
      fieldsLoading: false,
      fields: [],
    };
  },
  created() {
    this.fetchRequiredFields();
  },
  computed: {
    isViewOnly() {
      return this.checkoutflow.access === 'READ_ONLY' ? true : false;
    },
    isDisabled() {
      return this.isViewOnly || this.checkoutflow.deleted_at;
    },
    showChoices() {
      return [
        { label: 'Show', value: true },
        { label: 'Hide', value: false },
      ];
    },
  },
  methods: {
    fetchRequiredFields(refresh = false) {
      this.fieldsLoading = true;
      api
        .getRequiredFields(refresh)
        .then((response) => {
          this.fields = response.fields;
          this.fieldsLoading = false;

          if (
            this.checkoutflow.settings.fields &&
            this.checkoutflow.settings.fields.length
          ) {
            const shownFields = this.checkoutflow.settings.fields
              .filter((f) => f.show)
              .map((f) => f.name);

            this.fields.forEach((f, i) => {
              if (shownFields.indexOf(f.name) > -1) {
                this.fields[i].show = true;
              }
            });
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.fieldsLoading = false;
        });
    },
    saveFields() {
      this.fieldsSaving = true;
      const payload = {
        settings: {
          fields: this.fields.filter((f) =>
            Object.prototype.hasOwnProperty.call(f, 'show')
          ),
        },
      };

      if (payload.settings.fields.length) {
        api
          .updateCheckoutFlow(payload, this.checkoutflow.id)
          .then((response) => {
            this.$message({ type: 'success', message: response });
            this.fieldsSaving = false;
            EventBus.$emit('checkoutflow.refresh');
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
            this.fieldsSaving = false;
          });
      } else {
        this.fieldsSaving = false;
      }
    },
  },
};
</script>
