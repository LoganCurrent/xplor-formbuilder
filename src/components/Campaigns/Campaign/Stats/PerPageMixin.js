export default {
  methods: {
    handlePerPageChange(perPageLimitChange) {
      this.perPage = perPageLimitChange;
      this.fetchContacts(1, this.query);
    },
  },
};
