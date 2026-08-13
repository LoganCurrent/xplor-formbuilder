<template>
  <div class="contacts empty">
    <img
      src="https://assets.brandbot.com/public/empty-states/contact-list-rule.svg"
      class="illustration"
      alt="No contacts found illustration"
    />
    <h3>No contacts were found for this rule.</h3>
  </div>
</template>

<script>
export default {
  name: 'NoContactsFound',
};
</script>

<style scoped>
.contacts.empty {
  display: flex;
  align-items: center;
  flex-direction: column;
}
.illustration {
  display: block;
  margin-top: 2rem;
  margin-bottom: 1rem;
  width: 15rem;
}
h3 {
  margin: 0;
  font-size: 1.25rem;
  color: #1d364b;
  font-weight: 600;
}
</style>
