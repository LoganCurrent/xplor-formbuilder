<template>
  <div class="spacing-fields">
    <div
      v-for="group in groups"
      :key="group.prefix + group.shortLabel"
      class="spacing-group"
    >
      <div v-for="row in rowsFor(group)" :key="row.label" class="xy-row">
        <div class="xy-label">{{ row.label }}</div>
        <div class="xy-inputs">
          <div v-for="field in row.fields" :key="field.key" class="xy-input">
            <svg
              class="xy-icon"
              :class="'is-' + field.side"
              width="11"
              height="11"
              viewBox="0 0 11 11"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M1.38281 0V11M3.67925 3.19496V8.03948H8.3342V3.19496H3.67925Z"
                stroke="currentColor"
                stroke-width="0.806487"
                fill="none"
              />
            </svg>
            <ApolloInput
              type="number"
              :model-value="value(field.key)"
              :aria-label="field.aria"
              @update:model-value="set(field.key, $event)"
            />
            <div class="xy-stepper">
              <button
                type="button"
                class="xy-step"
                :aria-label="`Increase ${field.aria}`"
                @mousedown.prevent
                @click="nudge(field.key, 1)"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                  <path
                    d="M1.5 5.25L4 2.75L6.5 5.25"
                    stroke="currentColor"
                    stroke-width="1.25"
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class="xy-step"
                :aria-label="`Decrease ${field.aria}`"
                :disabled="value(field.key) <= 0"
                @mousedown.prevent
                @click="nudge(field.key, -1)"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                  <path
                    d="M1.5 2.75L4 5.25L6.5 2.75"
                    stroke="currentColor"
                    stroke-width="1.25"
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import {
  SYSTEM_CHECKOUT,
  defaultSpacingForType,
  usesButtonPadding,
} from '@/utils/landingPageLayout';

export default {
  name: 'LandingPageSpacingFields',
  props: {
    block: {
      type: Object,
      required: true,
    },
  },
  computed: {
    groups() {
      const groups = [{ label: 'Margin', shortLabel: 'Margin', prefix: 'margin' }];
      if (usesButtonPadding(this.block.type)) {
        groups.push({
          label:
            this.block.type === SYSTEM_CHECKOUT ? 'Button padding' : 'Padding',
          shortLabel:
            this.block.type === SYSTEM_CHECKOUT ? 'Button padding' : 'Padding',
          prefix: 'padding',
        });
      }
      return groups;
    },
  },
  methods: {
    rowsFor(group) {
      return [
        {
          label: `X ${group.shortLabel}`,
          fields: [
            {
              side: 'left',
              key: `${group.prefix}Left`,
              aria: `${group.label} left`,
            },
            {
              side: 'right',
              key: `${group.prefix}Right`,
              aria: `${group.label} right`,
            },
          ],
        },
        {
          label: `Y ${group.shortLabel}`,
          fields: [
            {
              side: 'top',
              key: `${group.prefix}Top`,
              aria: `${group.label} top`,
            },
            {
              side: 'bottom',
              key: `${group.prefix}Bottom`,
              aria: `${group.label} bottom`,
            },
          ],
        },
      ];
    },
    value(key) {
      const defaults = defaultSpacingForType(this.block.type);
      const raw = this.block.props?.[key];
      if (raw == null || raw === '') {
        return defaults[key];
      }
      const parsed = Number(raw);
      return Number.isNaN(parsed) ? defaults[key] : parsed;
    },
    set(key, raw) {
      const parsed = Number(raw);
      this.$emit('update-props', {
        [key]: Number.isNaN(parsed) ? 0 : parsed,
      });
    },
    nudge(key, delta) {
      this.set(key, Math.max(0, this.value(key) + delta));
    },
  },
};
</script>
<style lang="scss" scoped>
.spacing-fields {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin: 0.5rem 0 1rem;
}

.xy-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.xy-row:last-child {
  margin-bottom: 0;
}

.xy-label {
  flex: 0 0 6.75rem;
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.25;
  color: #1d364b;
}

.xy-inputs {
  display: flex;
  gap: 0.5rem;
  flex: 1;
  min-width: 0;
}

.xy-input {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex: 1;
  min-width: 0;
  padding: 0 0.2rem 0 0.5rem;
  border: 1px solid #d9e7f0;
  border-radius: 6px;
  background: #fff;
}

.xy-icon {
  flex-shrink: 0;
  color: #4b5563;
}

.xy-icon.is-top {
  transform: rotate(90deg);
}

.xy-icon.is-right {
  transform: rotate(180deg);
}

.xy-icon.is-bottom {
  transform: rotate(270deg);
}

.xy-input :deep(xpl-input) {
  flex: 1;
  min-width: 0;
  width: 100%;
  border: none;
  background: transparent;
  box-shadow: none;
}

.xy-input :deep(.xpl-input-wrapper),
.xy-input :deep(input) {
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  padding-left: 0;
}

.xy-input :deep(input[type='number']::-webkit-inner-spin-button),
.xy-input :deep(input[type='number']::-webkit-outer-spin-button) {
  -webkit-appearance: none;
  margin: 0;
}

.xy-stepper {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.xy-step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 0.85rem;
  padding: 0;
  border: none;
  background: transparent;
  color: #617080;
  cursor: pointer;
}

.xy-step:hover:not(:disabled) {
  color: #1589c2;
}

.xy-step:disabled {
  opacity: 0.35;
  cursor: default;
}
</style>
