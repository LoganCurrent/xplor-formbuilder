<template>
  <div>
    <div class="bb-row">
      <div style="width: 100%" class="right bb-col">
        <ApolloButton variant="primary" @click="newProgram"
          >Link new SheerID Program</ApolloButton
        >
      </div>
    </div>

    <div class="programs">
      <BbCard class="bb-card" v-for="program in programs" :key="program.id">
        <div class="bb-row">
          <div class="bb-col" style="width: 12.5%">
            <div v-if="program.enabled" class="sending-active">
              <ApolloIcon icon="circle-caret-right" />
              Live
            </div>
            <div v-if="!program.enabled" class="sending-inactive">
              <ApolloIcon icon="adjust-contrast-2" />
              Off
            </div>
          </div>
          <div class="bb-col" style="width: 70.83%">
            <div class="name">{{ program.name }}</div>
          </div>
          <div class="bb-col" style="width: 16.67%">
            <span class="pull-right bb-inline-block">
              <ApolloButton
                variant="secondary"
                size="sm"
                @click="viewProgram(program.uuid)"
                >View</ApolloButton
              ></span
            >
          </div>
        </div>
      </BbCard>
    </div>
  </div>
</template>
<script>
import { getSheerIDPrograms, createNewSheerIDProgram } from '@/api';

export default {
  data() {
    return {
      programs: [],
    };
  },
  created() {
    this.fetchPrograms();
  },
  methods: {
    viewProgram(uuid) {
      this.$router.push(`/apps/sheer-id/${uuid}`);
    },
    fetchPrograms() {
      getSheerIDPrograms()
        .then((response) => {
          this.programs = response.programs;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    newProgram() {
      this.$prompt('Name', 'New SheerID Program', {
        confirmButtonText: 'Create',
        cancelButtonText: 'Cancel',
        inputPattern: /^.{2,}$/,
        inputErrorMessage: 'At least 2 characters are required.',
      }).then(({ value }) => {
        this.createProgram(value);
      });
    },
    createProgram(name) {
      createNewSheerIDProgram({ name })
        .then((response) => {
          this.$router.push(`/apps/sheer-id/${response.program.uuid}`);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-col.right {
  display: flex;
  justify-content: flex-end;
}

.programs {
  margin-top: 2rem;
}

.programs .name {
  font-size: 1.125rem;
  font-weight: bold;
  letter-spacing: 0.15px;
  color: #172333;
}

.programs .bb-card + .bb-card {
  margin-top: 1rem;
}

.programs .bb-card .bb-row {
  display: flex;
  align-items: center;
}

.programs .bb-card .sending-active {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #6923f4;
  font-size: 0.875rem;
  font-weight: bold;
}

.bb-card .sending-inactive {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #d62929;
  font-size: 0.875rem;
  font-weight: bold;
}
</style>
