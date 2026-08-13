<template>
  <div>
    <div class="bb-container">
      <header class="bb-header">
        <div class="display-small">Targeted SMS</div>
      </header>
      <div class="bb-container inner">
        <aside class="bb-aside" style="width: 17rem">
          <div :class="['item', 'active']">All Targeted SMS</div>
        </aside>
        <main class="bb-main" v-loading="loading">
          <div class="bb-row heading">
            <div class="bb-col" style="width: 50%">
              <div class="display-medium">All Targeted SMS</div>
            </div>
            <div
              class="bb-col"
              style="
                display: flex;
                justify-content: flex-end;
                width: 33.33%;
                margin-left: 16.67%;
              "
            >
              <ApolloButton variant="primary" @click.prevent="newTargeted"
                >Create a new Targeted SMS</ApolloButton
              >
            </div>
          </div>

          <div class="bb-row search">
            <div class="bb-col" style="width: 100%">
              <ApolloInput placeholder="Search" v-model="query" />
            </div>
          </div>

          <BbCard
            class="bb-card"
            shadow="none"
            v-for="targeted in filteredTargeted"
            :key="targeted.id"
          >
            <div @click="$router.push('/apps/targeted-sms/' + targeted.uuid)">
              <div class="name">{{ targeted.name }}</div>
              <div class="small text-muted">
                Last updated on
                {{ $filters.humanDateTime(targeted.updated_at) }}
              </div>
              <div class="text-success small" v-if="targeted.sent">Sent</div>
            </div>
          </BbCard>
        </main>
      </div>
    </div>
  </div>
</template>
<script>
import { getTargetedSMS, createTargetedSMS } from '@/api';

export default {
  data() {
    return {
      loading: false,
      query: '',
      targeted_sms: {},
    };
  },
  created() {
    this.fetchTargetedSMS();
  },
  computed: {
    filteredTargeted() {
      if (!this.targeted_sms.data) {
        return [];
      }

      return this.targeted_sms.data;
    },
  },
  methods: {
    fetchTargetedSMS() {
      this.loading = true;
      getTargetedSMS()
        .then((response) => {
          this.targeted_sms = response.targeted_sms;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    newTargeted() {
      this.$prompt('Name', 'New Targeted SMS', {
        confirmButtonText: 'Create',
        cancelButtonText: 'Cancel',
        inputPattern: /^.{3,}$/,
        inputErrorMessage:
          'A Targeted SMS name of at least 3 characters is required.',
      }).then(({ value }) => {
        this.postTargeted(value);
      });
    },
    postTargeted(name) {
      const payload = {
        name,
      };
      createTargetedSMS(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.fetchTargetedSMS();
          this.$router.push(`/apps/targeted-sms/${response.targeted_sms.uuid}`);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 100;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding-left: 1.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.bb-main {
  margin-top: 3.75rem;
  height: calc(100vh - 6.75rem);
}

.bb-aside {
  margin-top: 3.75rem;
  height: calc(100vh - 6.75rem);
  padding-top: 2.5rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.bb-aside .item {
  display: flex;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  font-size: 0.875rem;
  color: #2e4457;
  transition: all 150ms ease-in-out;
  border-radius: 6px;
  margin-bottom: 0.375rem;
}

.bb-aside .item:hover,
.bb-aside .item.active {
  cursor: pointer;
  background-color: var(--xpl-color-secondary-bg-lm);
}

.bb-aside .item.active {
  font-weight: 700;
}

.bb-aside .item .count {
  margin-left: auto;
  color: #617080;
}

.bb-aside .heading {
  padding-left: 1rem;
  margin-top: 1.875rem;
  font-size: 1rem;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 1.25rem;
}

.bb-aside a {
  display: block;
  margin-top: 1rem;
  padding-left: 1rem;
  font-size: 0.875rem;
  color: #6923f4;
}

.container .container-inner {
  height: calc(100vh - 4rem);
  display: block;
  width: 100%;
  margin-top: 4rem;
  padding-top: 1.875rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.bb-main .heading {
  margin-bottom: 1.875rem;
}

.bb-main .heading .display-medium {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-row.search {
  margin-bottom: 2.5rem;
}

.bb-card + .bb-card {
  margin-top: 1rem;
}

.bb-card:hover,
.bb-card:focus {
  border-color: var(--xpl-color-secondary-lm);
  cursor: pointer;
}

.bb-card .name {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: #1d364b;
}
</style>
