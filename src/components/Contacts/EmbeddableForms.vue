<template>
  <transition name="fade">
    <div class="container-fluid" v-cloak>
      <div class="container-header">
        <h2>Sign Up Forms</h2>
        <!-- <button class="xpl-button xpl-button--primary" @click="new_form = true">Create Sign Up Form</button> -->
        <!-- we are disabling this legacy embeddd form for now and asking users to use the embedded forms in the forms flow -->
        <CreateForm v-if="new_form" />
      </div>
      <div class="datatable" v-if="forms && forms.data && forms.data.length">
        <div class="filters">
          <form @submit.prevent>
            <div class="input-group">
              <span class="input-group-addon">
                <ApolloIcon icon="magnifier" :size="16" />
              </span>
              <input
                type="search"
                name="query"
                v-model.trim="query"
                class="form-control"
                placeholder="Search"
              />
            </div>
          </form>
        </div>

        <div v-if="filteredForms.length">
          <table class="table bb-datatable table-hover">
            <thead>
              <tr>
                <td></td>
                <td></td>
                <td>Last 30 Days</td>
                <td>All Time</td>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="form in filteredForms"
                :key="form.uuid"
                @click="$router.push('/contacts/embed/' + form.uuid)"
              >
                <td></td>
                <td>
                  <h6>{{ form.name }}</h6>
                  <div class="small text-muted">
                    Last Updated on
                    {{ $filters.humanDateTime(form.updated_at) }}
                  </div>
                </td>
                <td class="last_30">
                  <div>
                    <ApolloIcon icon="people" />
                    <span class="text-muted" v-if="!form.last_30">&mdash;</span>
                    <span v-if="form.last_30">{{
                      $filters.prettyNumber(form.last_30)
                    }}</span>
                  </div>
                </td>
                <td class="all_time">
                  <div>
                    <ApolloIcon icon="people" />
                    <span class="text-muted" v-if="!form.all_time"
                      >&mdash;</span
                    >
                    <span v-if="form.all_time">{{
                      $filters.prettyNumber(form.all_time)
                    }}</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <img
        src="https://assets.brandbot.com/public/empty-states/signup-forms.svg"
        alt="No Forms!"
        class="illustration"
        v-if="forms && forms.data && !forms.data.length"
      />
      <p class="text-center" v-if="forms && forms.data && !forms.data.length">
        You have no Sign Up Forms!
      </p>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import CreateForm from './EmbeddableForms/CreateForm.vue';

export default {
  components: {
    CreateForm,
  },
  data() {
    return {
      query: '',
      new_form: false,
      forms: null,
    };
  },
  mounted() {
    EventBus.$on('create_form.close', () => {
      this.new_form = false;
    });
  },
  created() {
    this.fetchForms();
  },
  beforeUnmount() {
    EventBus.$off('create_form.close');
  },
  computed: {
    filteredForms() {
      if (!this.forms?.data) {
        return [];
      }
      if (!this.query) {
        return this.forms.data.filter((f) => !f.hidden);
      }

      return this.forms.data.filter(
        (f) =>
          !f.hidden &&
          f.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1
      );
    },
  },
  methods: {
    fetchForms() {
      api
        .getForms()
        .then((response) => {
          this.forms = response.forms;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
table h6 {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: #1d364b;
  margin: 0;
}

.bb-datatable {
  border: none;
  border-collapse: separate;
  border-spacing: 0 0.5rem;
}

.bb-datatable thead tr td {
  cursor: initial;
  border: none;
}

.bb-datatable tbody tr td {
  padding-top: 1rem;
  padding-bottom: 1rem;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5rem;
  color: #1d364b;
  // box-shadow: 0 1px 0 0 rgba(100, 164, 210, 0.13);
}

.bb-datatable tbody tr td:first-child {
  border-left: 1px solid var(--xpl-color-gray-400);
  border-top-left-radius: 6px;
  border-bottom-left-radius: 6px;
}

.bb-datatable tbody tr td:last-child {
  border-right: 1px solid var(--xpl-color-gray-400);
  border-top-right-radius: 6px;
  border-bottom-right-radius: 6px;
  max-width: none;
  width: auto;
}

td.last_30 div,
td.all_time div {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

td.last_30 :deep(xpl-icon) {
  color: rgb(96, 131, 233);
}
td.all_time :deep(xpl-icon) {
  color: rgb(195, 224, 249);
}

.illustration {
  margin-left: auto;
  margin-right: auto;
  display: block;
  margin-top: 2rem;
  margin-bottom: 1rem;
  width: 15rem;
}
</style>
