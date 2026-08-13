<template>
  <div>
    <xpl-dynamic-table>
      <div slot="header">
        <xpl-table-header>
          <xpl-table-header-cell v-if="hasSelectColumn" :width.attr="'48'">
            <xpl-checkbox
              :checked="isAllSelected"
              :indeterminate="hasPartialSelection"
              @change="handleSelectAll"
              :disabled="data.length === 0"
            />
          </xpl-table-header-cell>
          <xpl-table-header-cell
            v-for="(header, index) in headers"
            :key="index"
            :label="header.displayLabel === false ? '' : header.label"
            :width.attr="header.width"
            :type="header.type"
            :icon="header.icon"
            :sortable="header.sortable"
          />
        </xpl-table-header>
      </div>

      <div slot="body">
        <template v-if="hasData">
          <xpl-dynamic-table-row
            v-for="(row, rowIndex) in data"
            :key="rowIndex"
            :selected="isSelected(row.id)"
            :data-testid="'table-row-' + rowIndex"
          >
            <xpl-dynamic-table-cell
              v-if="hasSelectColumn"
              :width.attr="'48'"
              :data-testid="'table-cell-' + rowIndex + '-select'"
            >
              <xpl-checkbox
                :checked="isSelected(row.id)"
                @change="handleSelect(row.id)"
              />
            </xpl-dynamic-table-cell>
            <xpl-dynamic-table-cell
              v-for="(header, cellIndex) in headers"
              :key="cellIndex"
              :width.attr="header.width"
              :data-testid="'table-cell-' + rowIndex + '-' + cellIndex"
            >
              <slot
                v-if="header.key === 'button'"
                :name="'cell-' + header.key"
                :value="row[header.key]"
                :row="row"
              >
                <xpl-button
                  variant="secondary"
                  size="default"
                  @click="handleButtonClick(row)"
                  >{{ header.label }}</xpl-button
                >
              </slot>
              <slot
                v-else
                :name="'cell-' + header.key"
                :value="row[header.key]"
                :row="row"
              >
                <router-link
                  v-if="header.url"
                  :to="header.url(row)"
                  target="_blank"
                  :data-testid="`table-cell-url-name-${row.id}`"
                >
                  {{ row[header.key] }}
                </router-link>
                <template v-else>{{ row[header.key] }}</template>
                <Tags :header="header" :row="row" />
              </slot>
            </xpl-dynamic-table-cell>
          </xpl-dynamic-table-row>
        </template>
        <xpl-dynamic-table-row v-else class="no-data-row">
          <xpl-dynamic-table-cell class="no-data-cell">
            <div class="no-data-content">
              <BBLoader v-if="loading" height="2rem" width="2rem" />
              <p v-else class="no-data-text">No data available</p>
            </div>
          </xpl-dynamic-table-cell>
        </xpl-dynamic-table-row>
      </div>
    </xpl-dynamic-table>
    <div class="bottom-controls">
      <PerPageLimit
        :options="[10, 25, 50, 100]"
        :perPage="perPage"
        @change-limit="changeLimit"
      />
      <xpl-pagination
        :key="`pagination-${totalPages}`"
        :total-pages="totalPages"
        @pageChange="onPageChange"
      />
    </div>
  </div>
</template>

<script>
import Tags from '../Stats/Tags.vue';
import PerPageLimit from './PerPageLimit.vue';

export default {
  props: {
    headers: {
      type: Array,
      required: true,
    },
    data: {
      type: Array,
      required: true,
    },
    modelValue: {
      type: Array,
      default: () => [],
    },
    onButtonClick: {
      type: Function,
      default: () => {},
    },
    totalPages: {
      type: Number,
      required: true,
    },
    onPageChange: {
      type: Function,
      required: true,
    },
    hasSelectColumn: {
      type: Boolean,
      default: false,
    },
    perPage: {
      type: Number,
      default: 10,
    },
    handlePerPageChange: {
      type: Function,
      default: () => {},
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },
  components: {
    Tags,
    PerPageLimit,
  },
  emits: ['input', 'update:modelValue', 'perPageLimitChange'],
  computed: {
    isAllSelected() {
      return (
        this.data.length > 0 &&
        this.data.length === (this.modelValue || []).length
      );
    },
    hasPartialSelection() {
      const selectedCount = (this.modelValue || []).length;
      return selectedCount > 0 && selectedCount < this.data.length;
    },
    hasData() {
      return this.data.length > 0 && !this.loading;
    },
  },
  methods: {
    changeLimit(limit) {
      this.$emit('perPageLimitChange', limit);
    },
    isSelected(id) {
      return (this.modelValue || []).includes(id);
    },

    handleSelect(id) {
      const selected = [...(this.modelValue || [])];
      const index = selected.indexOf(id);
      if (index === -1) {
        selected.push(id);
      } else {
        selected.splice(index, 1);
      }
      this.$emit('input', selected);
      this.$emit('update:modelValue', selected);
    },

    handleSelectAll() {
      let newValue;
      if (this.isAllSelected) {
        newValue = [];
      } else {
        newValue = this.data.map((row) => row.id);
      }
      this.$emit('input', newValue);
      this.$emit('update:modelValue', newValue);
    },

    handleButtonClick(row) {
      if (this.onButtonClick) {
        this.onButtonClick(row);
      }
    },
  },
};
</script>

<style scoped>
.xpl-pagination__no-page-control {
  justify-content: flex-end;
}
.xpl-table-header-cell,
.xpl-dynamic-table-cell {
  justify-content: flex-start;
}
.loader-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
}
.bottom-controls {
  display: flex;
  justify-content: space-between;
  white-space: nowrap;
}

.tags-container {
  margin-left: 10px;
  display: flex;
  gap: 5px;
  align-items: center;
}

.tags-container__tag {
  margin: 0;
  padding: 5px 10px;
  background-color: #e1e2e8;
  border-radius: 20px;
}

.no-data-row {
  min-height: 200px;
}

.no-data-cell {
  text-align: center;
  justify-content: center;
  grid-column: 1 / -1;
  width: 100%;
  text-align: center;
}

.no-data-content {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 200px;
}

.no-data-text {
  margin: 0;
  color: #6b7280;
  font-size: 14px;
  font-weight: 500;
}
</style>
