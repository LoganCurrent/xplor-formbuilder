<template>
  <div>
    <div class="bb-row heading">
      <div class="bb-col" style="width: 50%">
        <div class="display-medium">Admin</div>
      </div>
    </div>

    <div class="bb-row">
      <div class="bb-col" style="width: 100%">
        <BrandbotTable :data="classes" :showSkeletonLoading="loading">
          <BrandbotTableColumn label="Class">
            <template #default="scope">
              <a
                :href="'/apps/class-reminders/' + scope.row.uuid"
                target="_blank"
                >{{ scope.row.class_name }}</a
              >
            </template>
          </BrandbotTableColumn>
          <BrandbotTableColumn prop="start_time" label="Time" />
          <BrandbotTableColumn
            prop="instructor_first_name"
            label="Instructor First Name"
          />
        </BrandbotTable>
      </div>
    </div>
  </div>
</template>
<script>
import { getClassScheduleAdmin } from '@/api';

export default {
  data() {
    return {
      loading: false,
      classes: [],
    };
  },
  created() {
    this.fetchClasses();
  },
  methods: {
    fetchClasses() {
      this.loading = true;
      getClassScheduleAdmin()
        .then((response) => {
          this.loading = false;
          this.classes = response.classes;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
