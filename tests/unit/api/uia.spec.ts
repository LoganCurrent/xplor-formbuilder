import authAxios from '@/api/AuthAxios';
import { axiosHttpErr } from 'tests/test-helpers';
import { getContactList } from '@/api/contacts.legacy.api';
import {
  UIASmartRule,
  applyTemplateProperties,
  getCategorizedConditions,
  getConditionCategories,
  getConditionTypeUIA,
  getContactListUIA,
  getContactListsAvailableConditionTypesUIA,
  getMultiselectItems,
  isUIAStepVisibleInSummary,
} from '@/api/uia';

jest.mock('@/api/AuthAxios');

jest.mock('@/api/contacts.legacy.api', () => {
  const { jest: j } =
    require('@jest/globals') as typeof import('@jest/globals');
  return { getContactList: j.fn() };
});

const OK_META = {
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {},
} as const;

/** Axios-shaped resolve value; `body` is what axios exposes as `response.data`. */
function ax<T>(body: T) {
  return { ...OK_META, data: body };
}

/** Core bridge responses where callers read `response.data.data`. */
function coreData<D>(inner: D) {
  return ax({ data: inner });
}

describe('@api/uia', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(authAxios.put).mockReset();
  });

  describe('isUIAStepVisibleInSummary', () => {
    it('hides hidden steps', () => {
      expect(isUIAStepVisibleInSummary({ hidden: true })).toBe(false);
    });

    it('hides optional steps that are not included', () => {
      expect(
        isUIAStepVisibleInSummary({ optional: true, included: false })
      ).toBe(false);
    });

    it('shows included optional steps and required steps', () => {
      expect(
        isUIAStepVisibleInSummary({ optional: true, included: true })
      ).toBe(true);
      expect(isUIAStepVisibleInSummary({ optional: false })).toBe(true);
    });
  });

  describe('UIASmartRule', () => {
    const base = { template_uuid: 't', template_version_uuid: 'v' };

    it('builds rule steps from condition templates', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          template_uuid: 't1',
          template_version_uuid: 'v1',
          steps: [
            {
              type: 'timeframe',
              step: 1,
              external_id: 'e1',
              default: { option: 'last_7', value: [7, 'days'] },
            },
          ],
        },
      });

      expect(result.uuid).toBe('UIA');
      expect(result.vendor_condition_template_uuid).toBe('t1');
      expect(result.steps[0]).toMatchObject({
        type: 'timeframe',
        selected_timeframe: 'last_7',
        selected_value: [7, 'days'],
      });
    });

    it('omits null entries from timeframe and count selected_value', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'timeframe',
              step: 1,
              external_id: 'e1',
              default: { option: 'x', value: [1, null, 2] },
            },
            {
              type: 'count',
              step: 2,
              external_id: 'e2',
              default: { option: 'gte', value: [null, 3] },
            },
          ],
        },
      });
      expect(result.steps[0]).toMatchObject({ selected_value: [1, 2] });
      expect(result.steps[1]).toMatchObject({ selected_value: [3] });
    });

    it('maps multiselect steps', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'multiselect',
              step: 1,
              external_id: 'm1',
              default: { option: 'all', value: ['a', 'b'] },
            },
          ],
        },
      });
      expect(result.steps[0]).toEqual({
        type: 'multiselect',
        step: 1,
        external_id: 'm1',
        selected_option: 'all',
        selected_value: ['a', 'b'],
      });
    });

    it('maps radio steps from matching option_id', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'r1',
              default: { option_id: 'opt-b' },
              options: [
                { option_id: 'opt-a', label: 'A' },
                { option_id: 'opt-b', label: 'B' },
              ],
            },
          ],
        },
      });
      expect(result.steps[0].selected_option).toEqual({
        option_id: 'opt-b',
        label: 'B',
      });
    });

    it('maps existence steps from default.option', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'existence',
              step: 1,
              external_id: 'ex1',
              default: { option: 'is_null' },
            },
          ],
        },
      });
      expect(result.steps[0]).toEqual({
        type: 'existence',
        step: 1,
        external_id: 'ex1',
        selected_option: 'is_null',
      });
    });

    it('omits optional steps when included is unset', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'r1',
              optional: true,
              default: { option_id: 'all' },
              options: [{ option_id: 'all', display_name: 'All' }],
            },
          ],
        },
      });
      expect(result.steps).toHaveLength(0);
    });

    it('omits optional steps when included is explicitly false', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [
            {
              type: 'timeframe',
              step: 1,
              external_id: 'tf1',
              default: { option: 'within_the_last', value: [5] },
            },
            {
              type: 'radio',
              step: 2,
              external_id: 'r1',
              optional: true,
              included: false,
              default: { option_id: 'all' },
              options: [{ option_id: 'all', display_name: 'All' }],
            },
            {
              type: 'radio',
              step: 3,
              external_id: 'r2',
              optional: true,
              included: true,
              default: { option_id: 'any' },
              options: [{ option_id: 'any', display_name: 'Any' }],
            },
          ],
        },
      });
      expect(result.steps).toHaveLength(2);
      expect(result.steps.map((s) => s.external_id)).toEqual(['tf1', 'r2']);
    });

    it('leaves unknown step types as base fields only', () => {
      const result = UIASmartRule({
        condition: {
          ...base,
          steps: [{ type: 'custom', step: 9, external_id: 'c1' }],
        },
      });
      expect(result.steps[0]).toEqual({
        type: 'custom',
        step: 9,
        external_id: 'c1',
      });
    });

    it('returns no steps when steps are omitted', () => {
      expect(UIASmartRule({ condition: base }).steps).toEqual([]);
    });
  });

  describe('getContactListsAvailableConditionTypesUIA', () => {
    it.each([
      [false, 'active', [{ uuid: 'c1' }]] as const,
      [true, 'both', []] as const,
    ])(
      'endpoint uses %s branch → list/%s',
      async (isDevAccount, branch, innerData) => {
        jest.mocked(authAxios.put).mockResolvedValueOnce(coreData(innerData));

        await expect(
          getContactListsAvailableConditionTypesUIA(isDevAccount)
        ).resolves.toEqual(innerData);

        expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
          endpoint: `/vendor-core/v1/conditions/list/${branch}`,
        });
      }
    );
  });

  describe('getMultiselectItems', () => {
    const payload = {
      name: 'step',
      external_id: 'ext',
      api_url: 'http://x',
    };

    it('returns condition-options response data', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce(ax([{ label: 'A' }]));

      await expect(getMultiselectItems(payload, 'tpl')).resolves.toEqual([
        { label: 'A' },
      ]);

      expect(authAxios.put).toHaveBeenCalledWith('bridge/condition-options', {
        ...payload,
        templateUuid: 'tpl',
      });
    });

    it('returns empty array when response data is missing', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce(ax(null));

      await expect(
        getMultiselectItems(
          { name: 's', external_id: 'e', api_url: 'http://x' },
          'tpl'
        )
      ).resolves.toEqual([]);
    });
  });

  describe('getConditionCategories', () => {
    it('returns condition_categories from bridge response', async () => {
      const cats = [{ id: 'cat-1', name: 'A', description: 'da' }];
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(coreData({ condition_categories: cats }));

      await expect(getConditionCategories()).resolves.toEqual(cats);
      expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/condition-categories',
      });
    });

    it('returns empty array when condition_categories is absent', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce(coreData({}));

      await expect(getConditionCategories()).resolves.toEqual([]);
    });
  });

  describe('getCategorizedConditions', () => {
    it('merges categories with conditions and drops N/A versions', async () => {
      jest.mocked(authAxios.put).mockImplementation(async (_url, body) => {
        const endpoint = (body as { endpoint: string }).endpoint;
        if (endpoint === '/vendor-core/v1/condition-categories') {
          return coreData({
            condition_categories: [
              { id: 'c1', name: 'Cat', description: 'circle-info' },
            ],
          });
        }
        if (endpoint === '/vendor-core/v1/conditions/list/active') {
          return coreData([
            {
              template_uuid: 't-good',
              version_uuid: 'v1',
              category_id: 'c1',
              label: 'Good',
            },
            {
              template_uuid: 't-na',
              version_uuid: 'N/A',
              category_id: 'c1',
              label: 'Skip',
            },
            {
              template_uuid: 't-null-cat',
              version_uuid: 'v2',
              category_id: null,
              label: 'Uncat',
            },
          ]);
        }
        throw new Error(`unexpected endpoint: ${endpoint}`);
      });

      const out = await getCategorizedConditions();

      expect(out.conditions['t-na']).toBeUndefined();
      expect(out.conditions['t-good']).toMatchObject({
        template_uuid: 't-good',
        category: 'Cat',
        category_info: 'circle-info',
      });
      expect(out.conditions['t-null-cat']).toMatchObject({
        template_uuid: 't-null-cat',
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      });
      expect(out.categories['null']).toEqual({
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      });
    });
  });

  describe('getConditionTypeUIA', () => {
    const conditionPutPayload = {
      condition_template_version: {
        uuid: 'ver-1',
        status: 'published',
        description: 'ver desc',
        steps: [{ type: 'radio', step: 1, external_id: 'r1' }],
      },
      condition_template: {
        uuid: 'tpl-1',
        name: 'Template',
        description: 'tpl desc',
        icon_url: 'https://icon',
      },
    };

    it('resolves template_uuid / version_uuid from alternate rule fields', async () => {
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(coreData(conditionPutPayload));

      await getConditionTypeUIA({
        template_uuid: 'tpl-alt',
        version_uuid: 'ver-alt',
      });

      expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/conditions/tpl-alt/version/ver-alt',
        templateUuid: 'tpl-alt',
      });
    });

    it('returns undefined when response data is missing', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce(ax({}));

      await expect(
        getConditionTypeUIA({
          vendor_condition_template_uuid: 't-miss',
          vendor_condition_template_version_uuid: 'v-miss',
        })
      ).resolves.toBeUndefined();
    });

    it('returns cached payload on second call without another network request', async () => {
      const keys = {
        vendor_condition_template_uuid: 'cache-tpl',
        vendor_condition_template_version_uuid: 'cache-ver',
      };

      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(
          coreData(cloneConditionPayload('cache-tpl', 'cache-ver'))
        );

      const first = await getConditionTypeUIA(keys);
      expect(authAxios.put).toHaveBeenCalledTimes(1);

      await expect(getConditionTypeUIA(keys)).resolves.toEqual(first);
      expect(authAxios.put).toHaveBeenCalledTimes(1);
    });
  });

  describe('applyTemplateProperties', () => {
    it('returns empty list unchanged', async () => {
      await expect(applyTemplateProperties([])).resolves.toEqual([]);
    });

    it('skips fetch when rule already has name', async () => {
      await applyTemplateProperties([
        {
          condition: {
            vendor_condition_template_uuid: 't1',
            vendor_condition_template_version_uuid: 'v1',
            name: 'Already',
            steps: [],
          },
        },
      ]);
      expect(authAxios.put).not.toHaveBeenCalled();
    });

    it('merges saved step values into fetched template steps', async () => {
      const tplUuid = 'merge-tpl';
      const verUuid = 'merge-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'radio', step: 1, external_id: 'r1' },
              { type: 'multiselect', step: 2, external_id: 'm1' },
              {
                type: 'include_exclude_multiselect',
                step: 3,
                external_id: 'ie1',
              },
              { type: 'timeframe', step: 4, external_id: 'tf1' },
              { type: 'count', step: 5, external_id: 'c1' },
              { type: 'existence', step: 6, external_id: 'ex1' },
              { type: 'other', step: 7, external_id: 'o1' },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'N',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              { external_id: 'r1', selected_option: { option_id: 'rid-1' } },
              {
                external_id: 'm1',
                selected_option: 'all',
                selected_value: ['x'],
              },
              { external_id: 'ie1', selected_option: 'none' },
              {
                external_id: 'tf1',
                selected_timeframe: 'last_30',
                selected_value: [30],
              },
              {
                external_id: 'c1',
                selected_option: 'gte',
                selected_value: [5],
              },
              { external_id: 'ex1', selected_option: 'is_not_null' },
              { external_id: 'o1', extra: 'ignored' },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const cond = list[0].condition as unknown as {
        steps: Array<{ type: string; default?: Record<string, unknown> }>;
      };
      expect(cond.steps[0].default).toEqual({ option_id: 'rid-1' });
      expect(cond.steps[1].default).toEqual({ option: 'all', value: ['x'] });
      expect(cond.steps[2].default).toEqual({ option: 'none' });
      expect(cond.steps[3].default).toEqual({
        option: 'last_30',
        value: [30],
      });
      expect(cond.steps[4].default).toEqual({ option: 'gte', value: [5] });
      expect(cond.steps[5].default).toEqual({ option: 'is_not_null' });
      expect(cond.steps[6].default).toBeUndefined();
    });

    it('marks optional template steps as included when present in saved rule', async () => {
      const tplUuid = 'optional-tpl';
      const verUuid = 'optional-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'timeframe', step: 1, external_id: 'tf1' },
              {
                type: 'radio',
                step: 2,
                external_id: 'opt1',
                optional: true,
              },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'Optional condition',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              {
                type: 'timeframe',
                step: 1,
                external_id: 'tf1',
                selected_timeframe: 'within_the_last',
                selected_value: [5],
              },
              {
                type: 'radio',
                step: 2,
                external_id: 'opt1',
                selected_option: { option_id: 'all', display_name: 'All' },
              },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const steps = (
        list[0].condition as {
          steps: Array<{ optional?: boolean; included?: boolean }>;
        }
      ).steps;
      expect(steps[0].included).toBeUndefined();
      expect(steps[1].optional).toBe(true);
      expect(steps[1].included).toBe(true);
    });

    it('keeps omitted optional steps after reload with included false', async () => {
      const tplUuid = 'omitted-optional-tpl';
      const verUuid = 'omitted-optional-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'timeframe', step: 1, external_id: 'tf1' },
              {
                type: 'radio',
                step: 2,
                external_id: 'opt1',
                optional: true,
              },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'Optional omitted',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              {
                type: 'timeframe',
                step: 1,
                external_id: 'tf1',
                selected_timeframe: 'within_the_last',
                selected_value: [5],
              },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const steps = (
        list[0].condition as {
          steps: Array<{
            external_id: string;
            optional?: boolean;
            included?: boolean;
          }>;
        }
      ).steps;

      expect(steps.map((s) => s.external_id)).toEqual(['tf1', 'opt1']);
      expect(steps[0].included).toBeUndefined();
      expect(steps[1].optional).toBe(true);
      expect(steps[1].included).toBe(false);
    });

    it('filters optional steps per rule when the same template is shared', async () => {
      const tplUuid = 'shared-tpl';
      const verUuid = 'shared-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'radio', step: 1, external_id: 'r1' },
              { type: 'multiselect', step: 2, external_id: 'm1' },
              { type: 'timeframe', step: 3, external_id: 'tf1' },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'Shared',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              { external_id: 'r1', selected_option: { option_id: 'opt-a' } },
              {
                external_id: 'm1',
                selected_option: 'all',
                selected_value: ['loc-a'],
              },
            ],
          },
        },
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              { external_id: 'r1', selected_option: { option_id: 'opt-b' } },
              {
                external_id: 'tf1',
                selected_timeframe: 'last_7',
                selected_value: [7],
              },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const first = list[0].condition as unknown as {
        steps: Array<{ type: string; default?: Record<string, unknown> }>;
      };
      const second = list[1].condition as unknown as {
        steps: Array<{ type: string; default?: Record<string, unknown> }>;
      };

      expect(first.steps.map((s) => s.type)).toEqual(['radio', 'multiselect']);
      expect(first.steps[0].default).toEqual({ option_id: 'opt-a' });
      expect(first.steps[1].default).toEqual({
        option: 'all',
        value: ['loc-a'],
      });

      expect(second.steps.map((s) => s.type)).toEqual(['radio', 'timeframe']);
      expect(second.steps[0].default).toEqual({ option_id: 'opt-b' });
      expect(second.steps[1].default).toEqual({
        option: 'last_7',
        value: [7],
      });
    });

    it('maps rule step values by external_id when payload order differs from template', async () => {
      const tplUuid = 'order-tpl';
      const verUuid = 'order-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'radio', step: 1, external_id: 'r1' },
              { type: 'multiselect', step: 2, external_id: 'm1' },
              { type: 'timeframe', step: 3, external_id: 'tf1' },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'Order',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              {
                external_id: 'tf1',
                selected_timeframe: 'last_30',
                selected_value: [30],
              },
              { external_id: 'r1', selected_option: { option_id: 'opt-z' } },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const cond = list[0].condition as unknown as {
        steps: Array<{ type: string; default?: Record<string, unknown> }>;
      };

      expect(cond.steps.map((s) => s.type)).toEqual(['radio', 'timeframe']);
      expect(cond.steps[0].default).toEqual({ option_id: 'opt-z' });
      expect(cond.steps[1].default).toEqual({
        option: 'last_30',
        value: [30],
      });
    });

    it('ignores stale rule steps whose external_id is absent from the template', async () => {
      const tplUuid = 'stale-tpl';
      const verUuid = 'stale-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            description: 'v',
            steps: [
              { type: 'radio', step: 1, external_id: 'r1' },
              { type: 'multiselect', step: 2, external_id: 'm1' },
            ],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'Stale',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: tplUuid,
            vendor_condition_template_version_uuid: verUuid,
            steps: [
              { external_id: 'r1', selected_option: { option_id: 'opt-a' } },
              {
                external_id: 'removed-step',
                selected_option: 'all',
                selected_value: ['orphan'],
              },
              {
                external_id: 'm1',
                selected_option: 'any',
                selected_value: ['loc-a'],
              },
            ],
          },
        },
      ];

      await applyTemplateProperties(list);

      const cond = list[0].condition as unknown as {
        steps: Array<{ type: string; default?: Record<string, unknown> }>;
      };

      expect(cond.steps.map((s) => s.type)).toEqual(['radio', 'multiselect']);
      expect(cond.steps[0].default).toEqual({ option_id: 'opt-a' });
      expect(cond.steps[1].default).toEqual({
        option: 'any',
        value: ['loc-a'],
      });
    });

    it('logs and continues when getConditionTypeUIA fails', async () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      jest
        .mocked(authAxios.put)
        .mockRejectedValueOnce(axiosHttpErr(500, { message: 'nope' }));

      const list = [
        {
          condition: {
            vendor_condition_template_uuid: 'bad-t',
            vendor_condition_template_version_uuid: 'bad-v',
            steps: [],
          },
        },
      ];

      await expect(applyTemplateProperties(list)).resolves.toEqual(list);
      expect(logSpy).toHaveBeenCalled();

      logSpy.mockRestore();
      errSpy.mockRestore();
    });

    it('throws when merging steps with invalid saved values', async () => {
      const tplUuid = 'throw-tpl';
      const verUuid = 'throw-ver';

      jest.mocked(authAxios.put).mockResolvedValueOnce(
        coreData({
          condition_template_version: {
            uuid: verUuid,
            status: 'published',
            steps: [{ type: 'radio', step: 1, external_id: 'r1' }],
          },
          condition_template: {
            uuid: tplUuid,
            name: 'N',
            description: 'D',
            icon_url: '',
          },
        })
      );

      const broken: { condition: Record<string, unknown> } = {
        condition: {
          vendor_condition_template_uuid: tplUuid,
          vendor_condition_template_version_uuid: verUuid,
          steps: [{ external_id: 'r1' }],
        },
      };

      await expect(
        applyTemplateProperties([broken] as Parameters<
          typeof applyTemplateProperties
        >[0])
      ).rejects.toThrow(TypeError);
    });
  });

  describe('getContactListUIA', () => {
    it.each([
      ['uuid-1', {}, null],
      [
        'uuid-2',
        { contact_list: { uuid: 'cl-1', name: 'List' } },
        { contact_list: { uuid: 'cl-1', name: 'List' } },
      ],
    ] as const)('maps getContactList(%s)', async (id, resolved, expected) => {
      jest.mocked(getContactList).mockResolvedValueOnce(resolved);
      await expect(getContactListUIA(id)).resolves.toEqual(expected);
      expect(getContactList).toHaveBeenCalledWith(id);
    });
  });
});

function cloneConditionPayload(tplUuid: string, verUuid: string) {
  return {
    condition_template_version: {
      uuid: verUuid,
      status: 'published',
      description: 'v',
      steps: [],
    },
    condition_template: {
      uuid: tplUuid,
      name: 'T',
      description: 'd',
      icon_url: '',
    },
  };
}
