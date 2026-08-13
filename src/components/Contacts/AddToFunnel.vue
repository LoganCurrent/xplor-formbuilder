<template>
  <div class="card">
    <div class="card-body">
      <div v-if="loading">
        <BBLoader width="16px" height="16px" />
      </div>
      <div v-if="!contact_stages.length && !loading">
        <p>This Contact is not in any Funnel.</p>
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click.stop="add_to_funnel = true"
          v-if="!add_to_funnel"
        >
          Add to funnel stage
        </button>
      </div>
      <div v-if="contact_stages.length">
        <div class="stages">
          <div class="stage" v-for="stage in contact_stages" :key="stage.id">
            <div>
              <h6>{{ stage.funnel }}</h6>
              <div>Stage: {{ stage.stage }}</div>
              <div class="small" style="margin-top: 0.5rem">
                Added on {{ $filters.humanDateTime(stage.created_at) }}
              </div>
            </div>
            <ApolloIcon icon="trash" @click.stop="removeFromFunnel(stage)" />
          </div>
        </div>
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click.stop="add_to_funnel = true"
          v-if="!add_to_funnel"
        >
          Add to another funnel stage
        </button>
      </div>

      <div v-if="add_to_funnel">
        <form @submit.prevent>
          <div class="form-group">
            <label>Funnel Stage</label>
            <ApolloFilterableSelect
              v-model="stage"
              :choices="funnelChoices"
              placeholder="Select Funnel Stage"
              value-key="id"
            />
          </div>

          <button
            type="button"
            class="xpl-button xpl-button--primary"
            @click.stop="addToStage"
            :disabled="!stage"
          >
            Add
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['contactId'],
  data() {
    return {
      add_to_funnel: false,
      loading: true,
      contact_stages: [],
      funnels: [],
      stage: null,
    };
  },
  computed: {
    funnelChoices() {
      return this.funnels.map((f) => ({ label: f.stage, value: f }));
    },
  },
  created() {
    this.fetchFunnels();
    this.contactStages();
  },
  methods: {
    fetchFunnels() {
      api
        .funnelsWithStages()
        .then((response) => {
          this.funnels = response.funnels;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addToStage() {
      this.add_to_funnel = false;
      const payload = {
        contact_id: this.contactId,
        stage_id: this.stage.id,
      };

      api
        .addContactToFunnel(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contactStages();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    contactStages() {
      api
        .stagesForContact(this.contactId)
        .then((response) => {
          this.loading = false;
          this.contact_stages = response.stages;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removeFromFunnel(stage) {
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to remove this Contact from this Funnel?'
        )
      ) {
        return;
      }

      const payload = {
        contact_id: this.contactId,
        stage_id: stage.id,
      };
      api
        .removeContactFromFunnel(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contactStages();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.stages {
  margin-bottom: 2rem;
}

.stages .stage {
  display: flex;
  justify-content: space-between;
  border-radius: 6px;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  font-size: 0.875rem;
  color: rgb(97, 112, 128);
  background-color: var(--xpl-color-background-lm);
}

.stages .stage h6 {
  font-weight: 700;
  font-size: 1rem;
  color: rgb(46, 68, 87);
  margin-bottom: 0.25rem;
}

.stages .stage :deep(xpl-icon) {
  cursor: pointer;
  color: #d62929;
}
</style>
