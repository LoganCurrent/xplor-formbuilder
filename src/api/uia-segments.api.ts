import { cloneDeep } from 'lodash';
import authAxios from './AuthAxios';
import {
  getContactList,
  saveSmartRule,
  updateContactList,
} from './contacts.legacy.api';
import { OPERATOR_KEYS } from '@/values/multiselect-operators';

export const FieldTypes = {
  COUNT: 'count',
  SELECT: 'radio',
  MULTI_SELECT: 'multiselect',
  TIMEFRAME: 'timeframe',
  EXISTENCE: 'existence',
} as const;

export interface ConditionTemplateBundle {
  condition_template: {
    uuid: string;
    [key: string]: unknown;
  };
  condition_template_version: {
    uuid: string;
    steps: ConditionStepTemplate[];
    [key: string]: unknown;
  };
}

export interface ConditionStepTemplate {
  type: string;
  step: number;
  external_id: string;
  optional?: boolean;
  default?: {
    option?: string;
    option_id?: string;
    value?: unknown[];
    [key: string]: unknown;
  };
  show?: unknown[];
  options?: Array<Record<string, unknown> & { option_id?: string }>;
}

export interface GeneratedConditionRule {
  uuid: string;
  frontend: boolean;
  vendor_condition_template_uuid: string;
  vendor_condition_template_version_uuid: string;
  steps: Record<string, unknown>[];
}

export function generateConditionStep(
  stepTemplate: ConditionStepTemplate
): Record<string, unknown> | undefined {
  const stepPayload: Record<string, unknown> = {
    type: stepTemplate.type,
    step: stepTemplate.step,
    external_id: stepTemplate.external_id,
  };
  switch (stepTemplate.type) {
    case FieldTypes.TIMEFRAME: {
      const tfDefault = stepTemplate.default!;
      stepPayload.selected_timeframe = tfDefault.option;
      stepPayload.selected_value = (tfDefault.value || []).filter(
        (x) => x != null
      );
      break;
    }
    case FieldTypes.MULTI_SELECT: {
      const fallback = Array.isArray(stepTemplate.show)
        ? stepTemplate.show[0]
        : 'any';
      const msDefault = stepTemplate.default!;
      stepPayload.selected_option = msDefault.option || fallback;
      stepPayload.selected_value = msDefault.value || [];
      break;
    }
    case FieldTypes.COUNT: {
      const cDefault = stepTemplate.default!;
      stepPayload.selected_option = cDefault.option;
      stepPayload.selected_value = (cDefault.value as unknown[])
        .filter((x) => x != null)
        .map((value) => +value);
      break;
    }
    case FieldTypes.SELECT: {
      const o = stepTemplate.options!.find(
        (x) => x.option_id === stepTemplate.default!.option_id
      );
      stepPayload.selected_option = { ...o };
      break;
    }
    case FieldTypes.EXISTENCE: {
      const exDefault = stepTemplate.default!;
      stepPayload.selected_option = exDefault.option || stepTemplate.show![0];
      break;
    }
    default:
      return;
  }
  return stepPayload;
}

export const generateConditionPayload = (
  conditionTemplate: ConditionTemplateBundle
): GeneratedConditionRule => {
  const { condition_template, condition_template_version } = conditionTemplate;
  return {
    uuid: 'UIA',
    frontend: true,
    vendor_condition_template_uuid: condition_template.uuid,
    vendor_condition_template_version_uuid: condition_template_version.uuid,
    steps: condition_template_version.steps
      .filter((step) => !step.optional)
      .map(generateConditionStep)
      .filter((step): step is Record<string, unknown> => step !== undefined),
  };
};

export interface UiaRuleStep {
  type: string;
  selected_option?: unknown;
  selected_value?: unknown[];
  selected_timeframe?: string;
}

export interface UiaRuleWithCondition {
  condition?: {
    steps: UiaRuleStep[];
  };
}

export const validateRules = (rules: UiaRuleWithCondition[]): boolean => {
  const isInvalid = rules.some(({ condition }) => {
    if (!condition) return true;
    return condition.steps.some((step) => {
      let isValid = true;
      switch (step.type) {
        case FieldTypes.TIMEFRAME: {
          const { selected_timeframe: selectedTimeframe, selected_value } =
            step;
          const selectedValue = Array.isArray(selected_value)
            ? selected_value
            : null;
          isValid =
            typeof selectedTimeframe === 'string' && selectedValue !== null;

          if (!isValid || selectedValue === null) break;

          if (selectedTimeframe === 'between') {
            isValid = selectedValue.length === 2;
          } else if (['all_time', 'none'].includes(selectedTimeframe)) {
            isValid = selectedValue.length === 0;
          } else {
            isValid = selectedValue.length === 1;
          }
          break;
        }
        case FieldTypes.MULTI_SELECT: {
          if (
            [
              OPERATOR_KEYS.INCLUDE,
              OPERATOR_KEYS.EXCLUDE_EXCEPT,
              OPERATOR_KEYS.EXCLUDE,
              OPERATOR_KEYS.INCLUDE_ONLY,
            ].includes(step.selected_option as string)
          ) {
            isValid =
              Array.isArray(step.selected_value) &&
              step.selected_value.length > 0;
          }
          break;
        }
        case FieldTypes.COUNT: {
          isValid =
            Array.isArray(step.selected_value) &&
            (step.selected_value as unknown[]).every(
              (value) => typeof value === 'number'
            );
          if (step.selected_option === 'between') {
            isValid = (step.selected_value as unknown[]).length === 2;
          } else {
            isValid = (step.selected_value as unknown[]).length === 1;
          }
          break;
        }

        case FieldTypes.SELECT: {
          isValid =
            typeof step.selected_option === 'object' &&
            step.selected_option !== null &&
            !!(step.selected_option as { option_id?: unknown }).option_id;
          break;
        }
        case FieldTypes.EXISTENCE: {
          isValid = Boolean(step.selected_option);
          break;
        }
      }
      return !isValid;
    });
  });

  return !isInvalid;
};

const getConditions = async (): Promise<unknown[]> => {
  const response = await authAxios.put('bridge/core-api', {
    endpoint: '/vendor-core/v1/conditions/list/active',
  });
  return response.data.data as unknown[];
};

const getCategories = async (): Promise<unknown[]> => {
  const endpoint = '/vendor-core/v1/condition-categories';
  const response = await authAxios.put('bridge/core-api', { endpoint });
  const data = response.data.data as
    | { condition_categories?: unknown[] }
    | undefined;
  return data?.condition_categories || [];
};

export interface CategoryEntry {
  category: string;
  category_info: string;
}

export interface CategorizedConditionsResult {
  categories: Record<string, CategoryEntry>;
  conditions: Record<string, unknown>;
}

export const getCategorizedConditions =
  async (): Promise<CategorizedConditionsResult> => {
    const [conditions, categories] = await Promise.all([
      getConditions(),
      getCategories(),
    ]);

    const categoriesMap = (
      categories as Array<{ id: string; name: string; description: string }>
    ).reduce(
      (acc, { id, name, description }) => {
        acc[id] = {
          category: name,
          category_info: description,
        };
        return acc;
      },
      {} as Record<string, CategoryEntry>
    );

    categoriesMap['null'] = {
      category: 'Uncategorized',
      category_info: 'Uncategorized conditions',
    };

    const categorizedConditions = (
      conditions as Array<{
        template_uuid: string;
        version_uuid: string;
        category_id: string | null;
        [key: string]: unknown;
      }>
    )
      .filter(({ version_uuid }) => version_uuid !== 'N/A')
      .reduce(
        (acc, condition) => {
          acc[condition.template_uuid] = Object.assign(
            condition,
            categoriesMap[String(condition.category_id)]
          );
          return acc;
        },
        {} as Record<string, unknown>
      );

    return {
      categories: categoriesMap,
      conditions: categorizedConditions,
    };
  };

export const fetchMultiselectOptions = async (
  step: { name: string; external_id: string; api_url: string },
  templateUuid: string
): Promise<unknown> => {
  const { name, external_id, api_url } = step;
  const response = await authAxios.put('bridge/condition-options', {
    name,
    external_id,
    api_url,
    templateUuid,
  });
  return response.data || [];
};

const templateCache: Record<string, unknown> = {};
const pendingRequests: Record<string, Promise<unknown>> = {};

const ConditionTemplateCache = {
  async get({
    templateUuid,
    versionUuid,
  }: {
    templateUuid: string;
    versionUuid: string;
  }): Promise<unknown> {
    const cacheKey = `${templateUuid}:${versionUuid}`;

    if (templateCache[cacheKey]) {
      return cloneDeep(templateCache[cacheKey]);
    }

    if (pendingRequests[cacheKey]) {
      return pendingRequests[cacheKey];
    }

    const url = `/vendor-core/v1/conditions/${templateUuid}/version/${versionUuid}`;
    pendingRequests[cacheKey] = (async () => {
      const response = await authAxios.put('bridge/core-api', {
        endpoint: url,
        templateUuid,
      });
      const data = response.data.data;
      templateCache[cacheKey] = cloneDeep(data);
      return cloneDeep(data);
    })().finally(() => {
      delete pendingRequests[cacheKey];
    });
    return pendingRequests[cacheKey];
  },

  has({
    templateUuid,
    versionUuid,
  }: {
    templateUuid: string;
    versionUuid: string;
  }): boolean {
    const cacheKey = `${templateUuid}:${versionUuid}`;
    return !!templateCache[cacheKey];
  },
};

export const getConditionTemplate = async ({
  templateUuid,
  versionUuid,
}: {
  templateUuid: string;
  versionUuid: string;
}): Promise<unknown> =>
  ConditionTemplateCache.get({ templateUuid, versionUuid });

export const fetchUiaSegment = async (
  uuid: string
): Promise<unknown | null> => {
  const { contact_list } = (await getContactList(uuid)) as {
    contact_list?: unknown;
  };
  if (!contact_list) return null;
  return contact_list;
};

export type UpdateSegmentConditionsOptions = {
  /**
   * When set to `horizontal`, also persist builder_version on the contact list
   * (top-level + metadata) so subsequent edits keep using XHB (not only empty
   * segments via the flag). Top-level matches create + isHorizontalBuilder.
   */
  builderVersion?: 'horizontal';
  segment?: {
    name?: string;
    description?: string | null;
    metadata?: Record<string, unknown> | null;
    builder_version?: string | null;
  };
};

export const updateSegmentConditions = async (
  segmentId: string,
  rule: unknown,
  options: UpdateSegmentConditionsOptions = {}
) => {
  const response = await authAxios.post('contacts/lists/smart-rule', {
    contact_list_id: segmentId,
    rule: JSON.stringify(rule),
  });

  const { builderVersion, segment } = options;
  if (
    builderVersion === 'horizontal' &&
    segment?.name &&
    segment.builder_version !== 'horizontal'
  ) {
    // Best-effort: rules already persisted above. A builder_version failure
    // must not reject the save — callers would show an error despite rules
    // succeeding. Persist top-level builder_version (same as create) because
    // isHorizontalBuilder / shouldUseXhbBuilder gate on that field, not
    // metadata alone; keep metadata in sync for consumers that read it there.
    try {
      await updateContactList(segmentId, {
        name: segment.name,
        description: segment.description ?? null,
        builder_version: 'horizontal',
        metadata: {
          ...(segment.metadata ?? {}),
          builder_version: 'horizontal',
        },
      });
    } catch (error) {
      console.warn(
        'Rules saved but failed to persist builder_version as horizontal:',
        error
      );
    }
  }

  return response;
};

export const refreshSmartRule = async (segment: {
  id: unknown;
  rule: unknown;
}): Promise<void> => {
  const payload = {
    contact_list_id: segment.id,
    rule: JSON.stringify(segment.rule),
  };
  await saveSmartRule(payload);
};
