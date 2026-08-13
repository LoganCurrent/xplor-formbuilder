<template>
  <div class="row">
    <span class="title">{{ step.name }}</span>
    <div>
      <div class="disable-caps">
        {{ countComponent(selected_option, selected_value) }}
      </div>
    </div>
  </div>
</template>

<script>
import { OPERATOR_DISPLAY_MAP } from '@/values/conditionOperators';

export default {
  name: 'CountSummary',
  props: ['step'],
  data() {
    return {
      operatorDisplayMap: OPERATOR_DISPLAY_MAP,
    };
  },
  computed: {
    selected_option() {
      return this.step.default
        ? this.step.default.option
        : this.step.selected_option;
    },
    selected_value() {
      return this.step.default
        ? this.step.default.value
        : this.step.selected_value;
    },
  },
  methods: {
    countComponent(filter, boundOne, boundTwo, label) {
      if (Array.isArray(boundOne)) {
        boundTwo = boundOne[1];
        boundOne = boundOne[0];
      }
      label = label || '';

      const useNewOperatorNames =
        this.$store.state.featureFlags.newOperatorNameInConditionBuilder;

      switch (filter) {
        case 'at_least': {
          const atLeastText = useNewOperatorNames
            ? this.operatorDisplayMap.at_least
            : 'At least';
          return `${atLeastText} ${boundOne} ${label}`;
        }
        case 'less_than': {
          const lessThanText = useNewOperatorNames
            ? this.operatorDisplayMap.less_than
            : 'Less than';
          return `${lessThanText} ${boundOne} ${label}`;
        }
        case 'exactly': {
          const exactlyText = useNewOperatorNames
            ? this.operatorDisplayMap.exactly
            : 'Exactly';
          return `${exactlyText} ${boundOne} ${label}`;
        }
        case 'between': {
          const betweenText = useNewOperatorNames
            ? this.operatorDisplayMap.between
            : 'Between';
          return `${betweenText} ${boundOne} and ${boundTwo} ${label}`;
        }
        case 'more_than': {
          const moreThanText = useNewOperatorNames
            ? this.operatorDisplayMap.greater_than
            : 'More than';
          return `${moreThanText} ${boundOne} ${label}`;
        }
        case 'greater_than': {
          const greaterThanText = this.operatorDisplayMap.greater_than;
          return `${greaterThanText} ${boundOne} ${label}`;
        }
        case 'less_than_or_equal_to': {
          const lessThanOrEqualText =
            this.operatorDisplayMap.less_than_or_equal_to;
          return `${lessThanOrEqualText} ${boundOne} ${label}`;
        }
        default:
          return boundTwo;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'summary_item.scss';
</style>
