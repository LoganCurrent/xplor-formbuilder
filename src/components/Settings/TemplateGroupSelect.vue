<template>
  <BbCard style="margin-top: 2rem; margin-bottom: 2rem">
    <div
      class="display-small"
      style="margin-bottom: 22px"
      data-test-group-assignments
    >
      Template Access Groups
    </div>
    <BBForm>
      <BBFormItem>
        <ApolloSelect
          v-model="groups.current_access_groups"
          mode="multi"
          clearable
          placeholder="Select a option"
          class="haasdasm"
          :choices="groupChoices"
          style="width: 100%"
        />
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
export default {
  props: ['selectedOptions', 'options'],
  data() {
    return {
      groups: {
        current_access_groups: this.selectedOptions,
        available_groups: this.options,
      },
    };
  },
  computed: {
    groupChoices() {
      return this.groups.available_groups?.map((option) => ({
        label: option.group_name,
        value: option.id,
      }));
    },
  },
  created() {},
  watch: {},
  methods: {},
};
</script>
<style lang="scss" scoped></style>
