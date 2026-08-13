import { cloneDeep } from 'lodash';
import authAxios from './AuthAxios';
import { getContactList } from './contacts.legacy.api';

interface UIASmartRuleCondition {
  condition: {
    template_uuid: string;
    template_version_uuid: string;
    steps?: UIAStep[];
  };
}

interface UIAStep {
  type: string;
  step: number;
  external_id: string;
  optional?: boolean;
  /** When optional is true, include in payload only when explicitly true. */
  included?: boolean;
  default?: {
    option?: string;
    option_id?: string;
    value?: unknown[];
    [key: string]: unknown;
  };
  options?: Array<{ option_id?: string; [key: string]: unknown }>;
}

export function isUIAStepVisibleInSummary(step: {
  hidden?: boolean;
  optional?: boolean;
  included?: boolean;
}): boolean {
  if (step.hidden) {
    return false;
  }
  if (step.optional && step.included !== true) {
    return false;
  }
  return true;
}

export function UIASmartRule(condition: UIASmartRuleCondition) {
  const rule = {
    uuid: 'UIA',
    frontend: true,
    vendor_condition_template_uuid: condition.condition.template_uuid,
    vendor_condition_template_version_uuid:
      condition.condition.template_version_uuid,
    steps: [] as Record<string, unknown>[],
  };
  condition.condition.steps?.forEach((step) => {
    if (step.optional && !step.included) {
      return;
    }
    const s: Record<string, unknown> = {
      type: step.type,
      step: step.step,
      external_id: step.external_id,
    };
    switch (step.type) {
      case 'timeframe': {
        const d = step.default!;
        s.selected_timeframe = d.option;
        s.selected_value = (d.value as unknown[]).filter((x) => x != null);
        break;
      }
      case 'multiselect': {
        const d = step.default!;
        s.selected_option = d.option;
        s.selected_value = d.value;
        break;
      }
      case 'count': {
        const d = step.default!;
        s.selected_option = d.option;
        s.selected_value = (d.value as unknown[]).filter((x) => x != null);
        break;
      }
      case 'radio': {
        const o = step.options!.find(
          (x) => x.option_id === step.default!.option_id
        );
        s.selected_option = { ...o };
        break;
      }
      case 'existence': {
        const d = step.default!;
        s.selected_option = d.option;
        break;
      }
      default:
        break;
    }
    rule.steps.push(s);
  });
  return rule;
}

export async function getContactListsAvailableConditionTypesUIA(
  isDevAccount = false
): Promise<unknown> {
  const response = await authAxios.put('bridge/core-api', {
    endpoint: `/vendor-core/v1/conditions/list/${isDevAccount ? 'both' : 'active'}`,
  });
  return response.data.data;
}

export const getConditionCategories = async (): Promise<unknown[]> => {
  const endpoint = '/vendor-core/v1/condition-categories';
  const response = await authAxios.put('bridge/core-api', { endpoint });
  return response.data.data?.condition_categories || [];
};

export const getCategorizedConditions = async () => {
  const [conditions, categories] = await Promise.all([
    getContactListsAvailableConditionTypesUIA(),
    getConditionCategories(),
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
    {} as Record<string, { category: string; category_info: string }>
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

export async function getMultiselectItems(
  step: { name: string; external_id: string; api_url: string },
  templateUuid: string
): Promise<unknown> {
  const response = await authAxios.put('bridge/condition-options', {
    name: step.name,
    external_id: step.external_id,
    api_url: step.api_url,
    templateUuid,
  });
  return response.data || [];
}

const cache: Record<string, unknown> = {};

interface ConditionRuleRef {
  vendor_condition_template_uuid?: string;
  template_uuid?: string;
  vendor_condition_template_version_uuid?: string;
  template_version_uuid?: string;
  version_uuid?: string;
}

export async function getConditionTypeUIA(
  rule: ConditionRuleRef
): Promise<unknown> {
  const templateUuid =
    rule.vendor_condition_template_uuid || rule.template_uuid;
  const versionUuid =
    rule.vendor_condition_template_version_uuid ||
    rule.template_version_uuid ||
    rule.version_uuid;
  const url = `/vendor-core/v1/conditions/${templateUuid}/version/${versionUuid}`;
  if (cache[url]) {
    return cloneDeep(cache[url]);
  }
  const response = await authAxios.put('bridge/core-api', {
    endpoint: url,
    templateUuid,
  });
  const data = response.data.data as Record<string, unknown> | undefined;
  if (data && data.condition_template_version && data.condition_template) {
    const ctv = data.condition_template_version as Record<string, unknown>;
    const ct = data.condition_template as Record<string, unknown>;
    ctv.template_version_uuid = ctv.uuid;
    ctv.template_uuid = ct.uuid;
    ctv.name = ct.name;
    ctv.version_status = ctv.status;
    ctv.description = ct.description;
    ctv.icon_url = ct.icon_url;
  }
  if (data) {
    cache[url] = cloneDeep(data);
    return cloneDeep(data);
  }
  return undefined;
}

interface RuleListItem {
  condition?: {
    vendor_condition_template_uuid?: string;
    vendor_condition_template_version_uuid?: string;
    steps?: unknown[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export async function applyTemplateProperties(
  ruleList: RuleListItem[]
): Promise<RuleListItem[]> {
  const templateByListItem = new WeakMap<
    RuleListItem,
    Record<string, unknown>
  >();
  if (ruleList && ruleList.length) {
    for (const item of ruleList) {
      const rule = item.condition || item;
      if (
        rule &&
        typeof rule === 'object' &&
        (rule as ConditionRuleRef).vendor_condition_template_uuid &&
        (rule as ConditionRuleRef).vendor_condition_template_version_uuid &&
        !(rule as { name?: string }).name
      ) {
        try {
          const template = (await getConditionTypeUIA(
            rule as ConditionRuleRef
          )) as {
            condition_template_version: Record<string, unknown>;
          };
          template.condition_template_version.steps = (
            template.condition_template_version.steps as UIAStep[]
          ).filter((stepSchema) => {
            if (stepSchema.optional) {
              return true;
            }
            return (
              Array.isArray(rule.steps) &&
              rule.steps.find(
                (step) => step.external_id === stepSchema.external_id
              )
            );
          });
          templateByListItem.set(item, template.condition_template_version);
        } catch (e) {
          console.log(e);
        }
      }
    }
  }

  if (ruleList && ruleList.length) {
    ruleList.forEach((rule) => {
      if (!rule.condition?.vendor_condition_template_uuid) {
        return;
      }
      const template = templateByListItem.get(rule);

      if (!template) {
        return;
      }
      const values = rule.condition.steps as Array<Record<string, unknown>>;

      rule.condition = cloneDeep(template) as RuleListItem['condition'];

      const templateSteps = (rule.condition as { steps: UIAStep[] }).steps;
      templateSteps.forEach((step) => {
        if (step.optional) {
          step.included = false;
        }
      });

      templateSteps.forEach((condition) => {
        const val = values.find(
          (step) => step.external_id === condition.external_id
        );
        if (!val) {
          return;
        }
        if (condition.optional) {
          condition.included = true;
        }
        switch (condition.type) {
          case 'radio': {
            condition.default = {
              option_id: (val.selected_option as { option_id: string })
                .option_id,
            };
            break;
          }
          case 'include_exclude_multiselect':
          case 'multiselect': {
            const multiselectDefault: Record<string, unknown> = {
              option: 'any',
            };
            if (val.selected_option) {
              multiselectDefault.option = val.selected_option as string;
            }
            if (val.selected_value) {
              multiselectDefault.value = val.selected_value;
            }
            condition.default = multiselectDefault;
            break;
          }
          case 'timeframe': {
            condition.default = {};
            condition.default.option = val.selected_timeframe as string;
            condition.default.value = val.selected_value as unknown[];
            break;
          }
          case 'count': {
            condition.default = {};
            condition.default.option = val.selected_option as string;
            condition.default.value = val.selected_value as unknown[];
            break;
          }
          case 'existence': {
            condition.default = {
              option: val.selected_option as string,
            };
            break;
          }
          default:
            break;
        }
      });
    });
  }

  return ruleList;
}

export async function getContactListUIA(uuid: string) {
  const r = (await getContactList(uuid)) as { contact_list?: unknown };
  const contactList = r.contact_list;
  if (!contactList) {
    return null;
  }
  return { contact_list: contactList };
}
