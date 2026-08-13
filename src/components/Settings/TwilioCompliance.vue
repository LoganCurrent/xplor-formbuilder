<template>
  <div
    class="bb-container"
    v-loading="loading"
    :class="loadError ? 'error-container resp-container' : 'resp-container'"
  >
    <iframe
      v-if="loaded && !loadError"
      :src="iframe.src"
      gesture="media"
      allow="encrypted-media"
      allowfullscreen
      class="resp-iframe"
    ></iframe>
    <div class="error-inner-container" v-if="loadError">
      <h3 class="error">
        Unable to Load: An error occurred while loading the Twilio compliance
        configuration settings. Please try again later.
      </h3>
      <ApolloButton variant="primary" @click.prevent="fetchXTC()"
        >Retry</ApolloButton
      >
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      loaded: false,
      loading: false,
      iframe: {
        src: '',
        errorMsg: '',
      },
      loadError: false,
    };
  },
  mounted() {
    this.fetchXTC();
  },
  methods: {
    async fetchXTC() {
      this.loadError = false;
      this.loading = true;
      try {
        const response = await api.fetchXTCBridge();
        this.iframe.src = response.url;
      } catch (err) {
        this.loadError = true;
        this.$message({ type: 'error', message: err });
      }
      this.loaded = true;
      this.loading = false;
    },
  },
};
</script>
<style lang="scss" scoped>
.resp-container {
  position: relative;
  overflow: hidden;
  height: 100vh;
  margin-top: -24px;
  margin-left: -40px;
  margin-right: -24px;
}
.resp-iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: 0;
}
.error-container {
  display: flex;
  justify-content: center;
  align-content: center;
  flex-direction: column;
  flex-wrap: wrap;
}

.error {
  max-width: 500px;
}
.size {
  width: 85px;
}
.error-inner-container {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
}
</style>
