import type {
  Category,
  CategorizedConditionOptions,
  ConditionOptionResult,
  ConditionsApiTransport,
  ConditionTemplate,
  MultiselectStepOption,
  MultiselectStepSchema,
} from '@xplortech/xhb-embed';
import { ApiError } from '@xplortech/xhb-embed';
import authAxios from '../api/AuthAxios';

export { ApiError };

/**
 * XHB MultiselectField builds slideout choices as
 * `{ label: name, value: String(option.value) }`. BrandBot's
 * condition-options API returns `{ id, name }` without `value`, which
 * becomes the literal checkbox value "undefined". Prefer `id` (unique),
 * then `name`.
 */
export function normalizeMultiselectOption(
  option: unknown
): MultiselectStepOption {
  if (!option || typeof option !== 'object') {
    const asString = String(option ?? '');
    return { id: 0, name: asString, value: asString };
  }

  const opt = option as {
    id?: string | number;
    name?: string;
    value?: unknown;
  };

  const id =
    typeof opt.id === 'number'
      ? opt.id
      : opt.id != null && opt.id !== ''
        ? Number(opt.id)
        : 0;
  const name = String(opt.name ?? opt.id ?? '');
  const value = opt.value != null ? opt.value : (opt.id ?? opt.name ?? '');

  return {
    id: Number.isFinite(id) ? id : 0,
    name,
    value,
  };
}

function toApiError(message: string, error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  const status = (error as { response?: { status?: number } })?.response
    ?.status;

  // Prefer HTTP_ERROR so host-specific messages are preserved (NETWORK_ERROR
  // in @xplortech/xhb-embed replaces the message with a connectivity string).
  return new ApiError('HTTP_ERROR', message, { status, error });
}

/**
 * BrandBot bridge transport for XHB embedded mode.
 * Compile-checked against the published `@xplortech/xhb-embed` contract.
 */
export class BrandbotBridgeConditionsAdapter implements ConditionsApiTransport {
  async getConditionOptions(): Promise<ConditionOptionResult[]> {
    try {
      const response = await authAxios.put('bridge/core-api', {
        endpoint: '/vendor-core/v1/conditions/list/active',
      });

      const data = response.data.data as ConditionOptionResult[] | undefined;

      if (!Array.isArray(data)) {
        throw new ApiError(
          'HTTP_ERROR',
          'Invalid response structure from bridge/core-api'
        );
      }

      return data
        .filter((condition) => condition.version_uuid !== 'N/A')
        .map((condition) => ({
          ...condition,
          category_id: this.coerceCategoryId(condition.category_id),
        }));
    } catch (error) {
      throw toApiError('Failed to fetch condition options', error);
    }
  }

  async getConditionCategories(): Promise<Category[]> {
    try {
      const endpoint = '/vendor-core/v1/condition-categories';
      const response = await authAxios.put('bridge/core-api', { endpoint });

      const data = response.data.data as
        | { condition_categories?: Category[] }
        | undefined;

      const categories = data?.condition_categories;

      if (!categories) {
        return [];
      }

      if (!Array.isArray(categories)) {
        throw new ApiError(
          'HTTP_ERROR',
          'Invalid response structure from bridge/core-api'
        );
      }

      return categories.map((category) => ({
        ...category,
        id: this.coerceId(category.id),
      }));
    } catch (error) {
      throw toApiError('Failed to fetch condition categories', error);
    }
  }

  async getConditionTemplate({
    templateUuid,
    versionUuid,
  }: {
    templateUuid: string;
    versionUuid: string;
  }): Promise<ConditionTemplate> {
    try {
      const response = await authAxios.put('bridge/core-api', {
        endpoint: `/vendor-core/v1/conditions/${templateUuid}/version/${versionUuid}`,
        templateUuid,
      });

      const data = response.data.data;

      if (!data) {
        throw new ApiError(
          'HTTP_ERROR',
          'No template data returned from bridge/core-api'
        );
      }

      return data as ConditionTemplate;
    } catch (error) {
      throw toApiError(
        `Failed to fetch condition template: ${templateUuid}/${versionUuid}`,
        error
      );
    }
  }

  async getMultiselectOptions(
    step: MultiselectStepSchema,
    templateUuid: string
  ): Promise<MultiselectStepOption[]> {
    try {
      const { name, external_id, api_url } = step;

      const response = await authAxios.put('bridge/condition-options', {
        name,
        external_id,
        api_url,
        templateUuid,
      });

      const options = Array.isArray(response.data) ? response.data : [];
      return options.map(normalizeMultiselectOption);
    } catch (error) {
      throw toApiError('Failed to fetch multiselect options', error);
    }
  }

  async getCategorizedConditions(): Promise<CategorizedConditionOptions> {
    try {
      const [conditions, rawCategories] = await Promise.all([
        this.getConditionOptions(),
        this.getConditionCategories(),
      ]);

      const categoriesMap = rawCategories.reduce(
        (acc, { id, name, description }) => {
          acc[String(id)] = {
            category: name,
            category_info: description,
          };
          return acc;
        },
        {} as Record<string, { category: string; category_info: string }>
      );

      // BrandBot uses string key "null" for uncategorized (String(null) === "null").
      categoriesMap['null'] = {
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      };

      const categorizedConditions = conditions.reduce(
        (acc, condition) => {
          const categoryId = String(condition.category_id);
          const categoryInfo =
            categoriesMap[categoryId] || categoriesMap['null'];

          acc[condition.template_uuid] = {
            ...condition,
            ...categoryInfo,
          };
          return acc;
        },
        {} as Record<string, unknown>
      );

      // Hide categories that have no selectable conditions (e.g. Prospects /
      // Members when all their templates are version_uuid N/A).
      const usedCategoryNames = new Set(
        Object.values(categorizedConditions).map(
          (condition) =>
            (condition as { category?: string }).category ?? 'Uncategorized'
        )
      );
      const filteredCategories = Object.fromEntries(
        Object.entries(categoriesMap).filter(([, { category }]) =>
          usedCategoryNames.has(category)
        )
      );

      // Package types categories as Record<number, …>; BrandBot also keys "null".
      return {
        categories: filteredCategories,
        conditions: categorizedConditions,
      } as CategorizedConditionOptions;
    } catch (error) {
      throw toApiError('Failed to fetch categorized conditions', error);
    }
  }

  private coerceCategoryId(
    value: string | number | null | undefined
  ): number | null {
    if (
      value === null ||
      value === undefined ||
      value === 'null' ||
      value === ''
    ) {
      return null;
    }
    if (typeof value === 'number') {
      return value;
    }
    const parsed = parseInt(String(value), 10);
    return Number.isNaN(parsed) ? null : parsed;
  }

  private coerceId(value: string | number): number {
    if (typeof value === 'number') {
      return value;
    }
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
}

export const brandbotBridgeConditionsAdapter: ConditionsApiTransport =
  new BrandbotBridgeConditionsAdapter();
