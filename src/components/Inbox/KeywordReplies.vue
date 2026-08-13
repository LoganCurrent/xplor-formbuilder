<template>
  <div class="bb-container keyword-replies-container">
    <main class="bb-main">
      <div class="display-small">SMS Keyword Replies</div>
      <BbCard class="bb-card" v-loading="loading">
        <div class="display-small">Active Keyword Replies</div>
        <BrandbotTable :data="keyword_replies">
          <BrandbotTableColumn prop="keyword" label="Keyword" />
          <BrandbotTableColumn prop="reply_contact" label="Contact Reply">
            <template #default="scope">
              <ApolloInput
                v-model="scope.row.reply_contact"
                v-if="scope.row.edit"
              />
              <span v-if="!scope.row.edit">{{ scope.row.reply_contact }}</span>
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn prop="reply_inbound" label="Inbound Reply">
            <template #default="scope">
              <ApolloInput
                v-model="scope.row.reply_inbound"
                v-if="scope.row.edit"
              />
              <span v-if="!scope.row.edit">{{ scope.row.reply_inbound }}</span>
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn label="Options" align="right" width="250px">
            <template #default="scope">
              <ApolloButton
                variant="secondary"
                size="sm"
                @click="setEditRow(scope.row)"
                v-if="!scope.row.edit"
                >Edit</ApolloButton
              >
              <ApolloButton
                variant="primary"
                state="warning"
                size="sm"
                @click="deleteKeyword(scope.row.id)"
                v-if="!scope.row.edit"
                >Delete</ApolloButton
              >
              <ApolloButton
                variant="primary"
                size="sm"
                @click="editKeyword(scope.row)"
                v-if="scope.row.edit"
                >Save</ApolloButton
              >
            </template>
          </BrandbotTableColumn>
        </BrandbotTable>
      </BbCard>
      <BbCard class="bb-card">
        <div class="display-small">Add new Keyword Reply</div>
        <BBForm @submit.prevent>
          <BBFormItem>
            <label>Keyword</label>
            <ApolloInput v-model.trim="keyword" placeholder="Keyword" />
            <div class="small text-muted">
              Your keyword has to be a single word and be unique across your
              account. No spaces or special characters are allowed.
            </div>
          </BBFormItem>
          <BBFormItem>
            <label>Auto-Reply for Existing Contact</label>
            <ApolloInput
              v-model="reply_contact"
              placeholder="Auto Reply for existing contacts"
            />
            <div class="small text-muted">
              This Auto Reply will be sent when we receive an SMS from an
              existing contact
            </div>
          </BBFormItem>
          <BBFormItem>
            <label>Auto-Reply for New Contact</label>
            <ApolloInput
              v-model="reply_inbound"
              placeholder="Auto Reply for new contacts"
            />
            <div class="small text-muted">
              This Auto Reply will be sent when we receive an SMS from a new
              contact
            </div>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click.stop="addKeyword"
              :loading="loading"
              :disabled="!keyword || !reply_contact || !reply_inbound"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>
    </main>
  </div>
</template>
<script>
import {
  saveKeywordReply,
  getKeywordReplies,
  deleteKeywordReply,
  updateKeywordReply,
} from '@/api';

export default {
  data() {
    return {
      loading: false,
      keyword: null,
      reply_contact: null,
      reply_inbound: null,
      keyword_replies: [],
    };
  },
  created() {
    this.getReplies();
  },
  methods: {
    setEditRow(row) {
      this.keyword_replies = this.keyword_replies.map((r) =>
        r.id === row.id ? { ...r, edit: true } : r
      );
    },
    getReplies() {
      this.loading = true;
      getKeywordReplies()
        .then((response) => {
          this.loading = false;
          this.keyword_replies = response.keyword_replies;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    editKeyword(keyword) {
      const payload = {
        reply_inbound: keyword.reply_inbound,
        reply_contact: keyword.reply_contact,
      };

      updateKeywordReply(keyword.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.getReplies();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    deleteKeyword(keywordReplyId) {
      this.$confirm('Are you sure you want to delete this Keyword Reply?').then(
        () => {
          this.removeKeyword(keywordReplyId);
        }
      );
    },
    removeKeyword(keywordReplyId) {
      deleteKeywordReply(keywordReplyId)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.getReplies();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addKeyword() {
      if (
        !this.keyword.length ||
        !this.reply_contact.length ||
        !this.reply_inbound.length
      ) {
        this.$message({ type: 'error', message: 'All fields are required' });
        return;
      }

      this.loading = true;

      const payload = {
        keyword: this.keyword,
        reply_contact: this.reply_contact,
        reply_inbound: this.reply_inbound,
      };

      saveKeywordReply(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.getReplies();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.keyword-replies-container {
  padding: 0;
  background-color: white;
  height: calc(100vh - 9rem);
}

.bb-card {
  margin-top: 1rem;
}
</style>
