<template>
  <div>
    <div class="alert">
      <img
        src="https://assets.brandbot.com/public/campaigns/behavior-only.svg"
      />
      <span v-if="mtAction !== 'MT Action'">{{
        tagAction === 'tag' ? 'Add tag(s)' : 'Remove tag(s)'
      }}</span>

      <span v-if="mtAction === 'MT Action' && tagAction === 'tag'"
        >Add tag(s)</span
      >
      <span v-if="mtAction === 'MT Action' && tagAction === 'untag'"
        >Add membership(s) or credit(s)</span
      >
    </div>

    <form @submit.prevent>
      <div class="form-group" v-if="mtAction !== 'MT Action'">
        <label
          >{{ tagAction === 'tag' ? 'Add' : 'Remove' }} the following
          tag(s)</label
        >
        <ApolloFilterableSelect
          v-model="selectedTags"
          :choices="tagChoices"
          mode="multi"
          value-key="id"
          placeholder="Select Tag(s)"
          creatable
          @create="createTag"
          @change="didChange"
        />
      </div>

      <div
        class="form-group"
        v-if="mtAction === 'MT Action' && tagAction === 'tag'"
      >
        <label>Add the following tag(s)</label
        ><ApolloFilterableSelect
          v-model="selectedTags"
          :choices="tagChoices"
          mode="multi"
          value-key="id"
          placeholder="Select Tag(s)"
          creatable
          @create="createTag"
          @change="didChange"
        />
      </div>

      <div
        class="form-group"
        v-if="mtAction === 'MT Action' && tagAction === 'untag'"
      >
        <label>Select from the following membership(s) and credit(s)</label
        ><ApolloFilterableSelect
          v-model="theCredit"
          :choices="creditChoices"
          mode="multi"
          value-key="id"
          placeholder="Select membership(s) or credit(s)"
          creatable
          @create="createTag"
          @change="didChange"
        />
      </div>

      <button
        v-if="mtAction !== 'MT Action'"
        class="xpl-button xpl-button--primary"
        :disabled="!selectedTags.length"
        @click="saveTags"
      >
        Save
      </button>
      <button
        v-if="mtAction === 'MT Action'"
        class="xpl-button xpl-button--primary"
        @click="saveTags"
      >
        Save
      </button>
    </form>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['campaignItemId', 'tagAction', 'selectedTagsProp', 'mtAction'],
  emits: ['update:test'],
  watch: {
    selectedTagsProp(newVal) {
      this.selectedTags = newVal;
    },
    selectedTags(newVal) {
      this.$emit('update:test', newVal);
    },
  },
  data() {
    return {
      tags: [],
      selectedTags: this.selectedTagsProp,
      credits: [
        {
          id: 66556,
          uuid: 'df35aaad-ef08-49e7-9823-c281a4zzaec40',
          type: 'brandbot',
          name: 'Pure Barre Irvine Monthly Unlimited',
          value: null,
          metadata: null,
          created_at: '2021-03-05 20:12:17',
          updated_at: '2021-03-05 20:12:17',
        },
        {
          id: 66556,
          uuid: 'df35aaad-ef08-445e7-9823-c281a4zzaec40',
          type: 'brandbot',
          name: 'Xponential All Access Membership',
          value: null,
          metadata: null,
          created_at: '2021-03-05 20:12:17',
          updated_at: '2021-03-05 20:12:17',
        },
        {
          id: 66556,
          uuid: 'df35aaad-ef08-49e7-9823-c286a4zzaec40',
          type: 'brandbot',
          name: 'Go All Access Membership',
          value: null,
          metadata: null,
          created_at: '2021-03-05 20:12:17',
          updated_at: '2021-03-05 20:12:17',
        },
      ],
      theCredit: [],
    };
  },
  created() {
    this.fetchTags();
  },
  computed: {
    tagChoices() {
      return this.tags.map((t) => ({
        label: t.name,
        value: t,
      }));
    },
    creditChoices() {
      return this.credits.map((c) => ({
        label: c.name,
        value: c,
      }));
    },
  },
  methods: {
    fetchTags() {
      api
        .getCustomTags()
        .then((response) => {
          this.tags = response.tags;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    didChange() {
      EventBus.$emit('campaign_item.edit_status.true');
    },
    createTag(tag) {
      const payload = {
        type: 'brandbot',
        name: tag,
        id: Math.floor(Math.random() * 10000000),
      };

      api
        .addCustomTag(payload)
        .then((response) => {
          this.selectedTags.push(response.tag);
          this.tags.push(response.tag);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveTags() {
      const payload = {
        tag_action: this.tagAction,
        tags: this.selectedTags.map((t) => t.id),
      };

      api
        .updateCampaignItem(this.campaignItemId, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          EventBus.$emit('tag_action.close');
          EventBus.$emit('campaign_item.edit_status.false');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.alert {
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  border-radius: 6px;
  background-color: rgba(180, 224, 250, 0.57);
  font-size: 0.75rem;
  font-weight: 700;
  color: rgb(46, 68, 87);
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.625rem;
  padding-bottom: 0.625rem;
}

.alert img {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  flex-grow: 0;
  margin-right: 0.75rem;
}
</style>
