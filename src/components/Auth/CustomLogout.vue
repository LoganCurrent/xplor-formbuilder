<template>
  <div class="logout">
    <figure data-test-goodbye-gif>
      <img :src="`/static/gifs/${getGif()}`" alt="Come Back Soon!" />
    </figure>
    <a href="/login" class="xpl-button xpl-button--primary" data-test-login-btn
      >Login</a
    >
  </div>
</template>
<script>
export default {
  data() {
    return {
      gifs: [
        'no-no-come-back.gif',
        'until-next-time.gif',
        'come_back_soon_gif_360.gif',
      ],
    };
  },
  mounted() {
    this.$message({
      type: 'success',
      message: "You've been logged out successfully!",
    });
  },
  methods: {
    getGif() {
      const { gifs } = this;
      return gifs[Math.floor(Math.random() * gifs.length)];
    },
  },
};
</script>
<style lang="scss" scoped>
.logout {
  background: var(--xpl-color-background-lm);
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  padding-bottom: 4rem;
}

figure {
  margin: 0 auto 1rem;
}

figure img {
  display: block;
  max-width: 25rem;
  width: 100%;
}
</style>
