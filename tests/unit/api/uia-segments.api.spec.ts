import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import { axiosHttpErr } from 'tests/test-helpers';
import {
  type ConditionStepTemplate,
  FieldTypes,
  generateConditionPayload,
  generateConditionStep,
  getCategorizedConditions,
  fetchMultiselectOptions,
  getConditionTemplate,
  fetchUiaSegment,
  refreshSmartRule,
  updateSegmentConditions,
  validateRules,
} from '@/api/uia-segments.api';
import { OPERATOR_KEYS } from '@/values/multiselect-operators';
import {
  getContactList,
  saveSmartRule,
  updateContactList,
} from '@/api/contacts.legacy.api';
import { cloneDeep } from 'lodash';

jest.mock('@/api/AuthAxios');
jest.mock('@/api/contacts.legacy.api', () => ({
  getContactList: jest.fn(),
  saveSmartRule: jest.fn(),
  updateContactList: jest.fn(),
}));
jest.mock('lodash', () => ({
  cloneDeep: jest.fn(),
}));

describe('uia-segments.api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateConditionStep', () => {
    it('maps timeframe defaults and strips null entries from selected_value', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.TIMEFRAME,
        step: 1,
        external_id: 'tf-1',
        default: {
          option: 'last_7_days',
          value: [7, null, 'days'],
        },
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.TIMEFRAME,
        step: 1,
        external_id: 'tf-1',
        selected_timeframe: 'last_7_days',
        selected_value: [7, 'days'],
      });
    });

    it('defaults timeframe selected_value to an empty array when value is missing', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.TIMEFRAME,
        step: 1,
        external_id: 'tf-1',
        default: {
          option: 'all_time',
        },
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.TIMEFRAME,
        step: 1,
        external_id: 'tf-1',
        selected_timeframe: 'all_time',
        selected_value: [],
      });
    });

    it('maps multiselect defaults', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        default: {
          option: 'include',
          value: ['a', 'b'],
        },
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        selected_option: 'include',
        selected_value: ['a', 'b'],
      });
    });

    it('uses first show entry when multiselect default option is missing', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        show: ['from_show', 'other'],
        default: {
          value: ['x'],
        },
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        selected_option: 'from_show',
        selected_value: ['x'],
      });
    });

    it("uses any for multiselect selected_option when no option and show isn't an array", () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        default: {},
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.MULTI_SELECT,
        step: 2,
        external_id: 'ms-1',
        selected_option: 'any',
        selected_value: [],
      });
    });

    it('coerces count values to numbers and omits nulls', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.COUNT,
        step: 3,
        external_id: 'c-1',
        default: {
          option: 'between',
          value: ['10', null, '20'],
        },
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.COUNT,
        step: 3,
        external_id: 'c-1',
        selected_option: 'between',
        selected_value: [10, 20],
      });
    });

    it('copies the radio option matching default option_id', () => {
      const option = {
        option_id: 'opt-1',
        name: 'One',
        value: 1,
      };
      const step: ConditionStepTemplate = {
        type: FieldTypes.SELECT,
        step: 4,
        external_id: 'r-1',
        default: { option_id: 'opt-1' },
        options: [{ option_id: 'opt-2' }, option],
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.SELECT,
        step: 4,
        external_id: 'r-1',
        selected_option: { ...option },
      });
    });

    it('maps existence defaults from default.option', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.EXISTENCE,
        step: 5,
        external_id: 'ex-1',
        default: { option: 'is_null' },
        show: ['is_null', 'is_not_null'],
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.EXISTENCE,
        step: 5,
        external_id: 'ex-1',
        selected_option: 'is_null',
      });
    });

    it('uses first show entry when existence default option is missing', () => {
      const step: ConditionStepTemplate = {
        type: FieldTypes.EXISTENCE,
        step: 5,
        external_id: 'ex-1',
        show: ['is_not_null', 'is_null'],
        default: {},
      };

      expect(generateConditionStep(step)).toEqual({
        type: FieldTypes.EXISTENCE,
        step: 5,
        external_id: 'ex-1',
        selected_option: 'is_not_null',
      });
    });

    it('returns undefined for unsupported step types', () => {
      expect(
        generateConditionStep({
          type: 'unknown-field',
          step: 9,
          external_id: 'x',
        })
      ).toBeUndefined();
    });
  });

  describe('generateConditionPayload', () => {
    const mockConditionTemplate = {
      condition_template: {
        uuid: 'template-uuid-123',
      },
      condition_template_version: {
        uuid: 'version-uuid-456',
        steps: [
          {
            type: 'timeframe',
            step: 1,
            external_id: 'timeframe-ext-1',
            default: {
              option: 'last_30_days',
              value: [30, 'days'],
            },
          },
          {
            type: 'multiselect',
            step: 2,
            external_id: 'multiselect-ext-1',
            default: {
              option: 'selected_options',
              value: ['option1', 'option2'],
            },
          },
          {
            type: 'count',
            step: 3,
            external_id: 'count-ext-1',
            default: {
              option: 'greater_than',
              value: [5, null],
            },
          },
          {
            type: 'radio',
            step: 4,
            external_id: 'radio-ext-1',
            default: {
              option_id: 'option-1',
            },
            options: [
              { option_id: 'option-1', name: 'Option 1', value: 'value1' },
              { option_id: 'option-2', name: 'Option 2', value: 'value2' },
            ],
          },
        ],
      },
    };

    it('omits optional steps from steps array', () => {
      const withOptional = {
        ...mockConditionTemplate,
        condition_template_version: {
          ...mockConditionTemplate.condition_template_version,
          steps: [
            ...mockConditionTemplate.condition_template_version.steps,
            {
              type: 'multiselect',
              step: 99,
              external_id: 'skip-me',
              optional: true,
              default: {
                option: 'include',
                value: ['nope'],
              },
            },
          ],
        },
      };

      const result = generateConditionPayload(withOptional);

      expect(result.steps).toHaveLength(4);
      expect(
        result.steps.some(
          (s) => (s as { external_id?: string }).external_id === 'skip-me'
        )
      ).toBe(false);
    });

    it('omits unrecognized step types so JSON serialization has no null entries', () => {
      const withUnknownType = {
        ...mockConditionTemplate,
        condition_template_version: {
          ...mockConditionTemplate.condition_template_version,
          steps: [
            ...mockConditionTemplate.condition_template_version.steps,
            {
              type: 'future-vendor-field',
              step: 98,
              external_id: 'unknown-step',
            },
          ],
        },
      };

      const result = generateConditionPayload(withUnknownType);

      expect(result.steps).toHaveLength(4);
      expect(
        result.steps.some(
          (s) => (s as { external_id?: string }).external_id === 'unknown-step'
        )
      ).toBe(false);

      const roundTrip = JSON.parse(JSON.stringify(result)) as {
        steps: unknown[];
      };
      expect(roundTrip.steps).toHaveLength(4);
      expect(roundTrip.steps.every((s) => s != null)).toBe(true);
    });

    it('should generate correct payload for all field types', () => {
      const result = generateConditionPayload(mockConditionTemplate);

      expect(result).toEqual({
        uuid: 'UIA',
        frontend: true,
        vendor_condition_template_uuid: 'template-uuid-123',
        vendor_condition_template_version_uuid: 'version-uuid-456',
        steps: [
          {
            type: 'timeframe',
            step: 1,
            external_id: 'timeframe-ext-1',
            selected_timeframe: 'last_30_days',
            selected_value: [30, 'days'],
          },
          {
            type: 'multiselect',
            step: 2,
            external_id: 'multiselect-ext-1',
            selected_option: 'selected_options',
            selected_value: ['option1', 'option2'],
          },
          {
            type: 'count',
            step: 3,
            external_id: 'count-ext-1',
            selected_option: 'greater_than',
            selected_value: [5],
          },
          {
            type: 'radio',
            step: 4,
            external_id: 'radio-ext-1',
            selected_option: {
              option_id: 'option-1',
              name: 'Option 1',
              value: 'value1',
            },
          },
        ],
      });
    });
  });

  describe('validateRules', () => {
    it('returns false when condition is missing', () => {
      expect(validateRules([{}])).toBe(false);
    });

    it('returns false when multiselect include has empty selected_value', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.MULTI_SELECT,
                  selected_option: OPERATOR_KEYS.INCLUDE,
                  selected_value: [],
                },
              ],
            },
          },
        ])
      ).toBe(false);
    });

    it('returns true when multiselect include has values', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.MULTI_SELECT,
                  selected_option: OPERATOR_KEYS.INCLUDE,
                  selected_value: ['a'],
                },
              ],
            },
          },
        ])
      ).toBe(true);
    });

    it('returns false when non-between count has more than one value', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.COUNT,
                  selected_option: 'eq',
                  selected_value: [1, 2],
                },
              ],
            },
          },
        ])
      ).toBe(false);
    });

    it('returns false when between count does not have exactly two values', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.COUNT,
                  selected_option: 'between',
                  selected_value: [1],
                },
              ],
            },
          },
        ])
      ).toBe(false);
    });

    it('returns false when radio select has no option_id', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.SELECT,
                  selected_option: {},
                },
              ],
            },
          },
        ])
      ).toBe(false);
    });

    it('returns false when existence step has no selected_option', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.EXISTENCE,
                  selected_option: '',
                },
              ],
            },
          },
        ])
      ).toBe(false);
    });

    it('returns true when existence step has selected_option', () => {
      expect(
        validateRules([
          {
            condition: {
              steps: [
                {
                  type: FieldTypes.EXISTENCE,
                  selected_option: 'is_null',
                },
              ],
            },
          },
        ])
      ).toBe(true);
    });

    describe('timeframe steps', () => {
      it('returns true for a single-value timeframe operator', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'within_the_last',
                    selected_value: [7],
                  },
                ],
              },
            },
          ])
        ).toBe(true);
      });

      it('returns true for between with exactly two values', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'between',
                    selected_value: ['2024-01-01', '2024-12-31'],
                  },
                ],
              },
            },
          ])
        ).toBe(true);
      });

      it('returns true for all_time and none with empty selected_value', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'all_time',
                    selected_value: [],
                  },
                ],
              },
            },
          ])
        ).toBe(true);

        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'none',
                    selected_value: [],
                  },
                ],
              },
            },
          ])
        ).toBe(true);
      });

      it('returns false when selected_timeframe is missing', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_value: [7],
                  },
                ],
              },
            },
          ])
        ).toBe(false);
      });

      it('returns false when selected_value is not an array', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'within_the_last',
                    selected_value: 7 as unknown as unknown[],
                  },
                ],
              },
            },
          ])
        ).toBe(false);
      });

      it('returns false when between does not have exactly two values', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'between',
                    selected_value: ['2024-01-01'],
                  },
                ],
              },
            },
          ])
        ).toBe(false);
      });

      it('returns false when all_time or none has non-empty selected_value', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'all_time',
                    selected_value: [1],
                  },
                ],
              },
            },
          ])
        ).toBe(false);

        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'none',
                    selected_value: ['x'],
                  },
                ],
              },
            },
          ])
        ).toBe(false);
      });

      it('returns false when a single-value operator has the wrong number of values', () => {
        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'before',
                    selected_value: [],
                  },
                ],
              },
            },
          ])
        ).toBe(false);

        expect(
          validateRules([
            {
              condition: {
                steps: [
                  {
                    type: FieldTypes.TIMEFRAME,
                    selected_timeframe: 'before',
                    selected_value: ['2024-01-01', '2024-02-01'],
                  },
                ],
              },
            },
          ])
        ).toBe(false);
      });
    });
  });

  describe('getCategorizedConditions', () => {
    const mockConditions = [
      {
        template_uuid: 'template-1',
        version_uuid: 'version-1',
        category_id: 'category-1',
        name: 'Condition 1',
      },
      {
        template_uuid: 'template-2',
        version_uuid: 'version-2',
        category_id: null,
        name: 'Condition 2',
      },
    ];

    const mockCategories = [
      {
        id: 'category-1',
        name: 'Category 1',
        description: 'Description 1',
      },
    ];

    it('should return categorized conditions with categories', async () => {
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce({
          data: { data: mockConditions },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as AxiosError['config'],
        })
        .mockResolvedValueOnce({
          data: { data: { condition_categories: mockCategories } },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as AxiosError['config'],
        });

      const result = await getCategorizedConditions();

      expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/conditions/list/active',
      });
      expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/condition-categories',
      });

      expect(result).toEqual({
        categories: {
          'category-1': {
            category: 'Category 1',
            category_info: 'Description 1',
          },
          null: {
            category: 'Uncategorized',
            category_info: 'Uncategorized conditions',
          },
        },
        conditions: {
          'template-1': {
            template_uuid: 'template-1',
            version_uuid: 'version-1',
            category_id: 'category-1',
            name: 'Condition 1',
            category: 'Category 1',
            category_info: 'Description 1',
          },
          'template-2': {
            template_uuid: 'template-2',
            version_uuid: 'version-2',
            category_id: null,
            name: 'Condition 2',
            category: 'Uncategorized',
            category_info: 'Uncategorized conditions',
          },
        },
      });
    });

    it('should handle empty categories response', async () => {
      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce({
          data: { data: mockConditions },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as AxiosError['config'],
        })
        .mockResolvedValueOnce({
          data: { data: {} },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as AxiosError['config'],
        });

      const result = await getCategorizedConditions();

      expect(result.categories).toEqual({
        null: {
          category: 'Uncategorized',
          category_info: 'Uncategorized conditions',
        },
      });
    });
  });

  describe('fetchMultiselectOptions', () => {
    const mockStep = {
      name: 'test-step',
      external_id: 'test-ext-id',
      api_url: 'test-api-url',
    };
    const mockTemplateUuid = 'template-uuid-123';
    const mockResponse = ['option1', 'option2', 'option3'];

    it('should fetch multiselect options successfully', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      const result = await fetchMultiselectOptions(mockStep, mockTemplateUuid);

      expect(authAxios.put).toHaveBeenCalledWith('bridge/condition-options', {
        name: 'test-step',
        external_id: 'test-ext-id',
        api_url: 'test-api-url',
        templateUuid: 'template-uuid-123',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getConditionTemplate', () => {
    const mockTemplateUuid = 'template-uuid-123';
    const mockVersionUuid = 'version-uuid-456';
    const mockTemplateData = {
      template_uuid: mockTemplateUuid,
      version_uuid: mockVersionUuid,
      name: 'Test Template',
      steps: [],
    };

    it('should fetch template data successfully', async () => {
      jest.mocked(authAxios.put).mockResolvedValueOnce({
        data: { data: mockTemplateData },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });
      jest.mocked(cloneDeep).mockReturnValue(mockTemplateData);

      const result = await getConditionTemplate({
        templateUuid: mockTemplateUuid,
        versionUuid: mockVersionUuid,
      });

      expect(authAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: `/vendor-core/v1/conditions/${mockTemplateUuid}/version/${mockVersionUuid}`,
        templateUuid: mockTemplateUuid,
      });
      expect(result).toEqual(mockTemplateData);
    });
  });

  describe('fetchUiaSegment', () => {
    const mockUuid = 'segment-uuid-123';
    const mockContactList = {
      id: 1,
      name: 'Test Contact List',
      contacts: [],
    };

    it('should return contact list when available', async () => {
      jest.mocked(getContactList).mockResolvedValueOnce({
        contact_list: mockContactList,
      });

      const result = await fetchUiaSegment(mockUuid);

      expect(getContactList).toHaveBeenCalledWith(mockUuid);
      expect(result).toEqual(mockContactList);
    });

    it('should return null when contact list is not available', async () => {
      jest.mocked(getContactList).mockResolvedValueOnce({
        contact_list: null,
      });

      const result = await fetchUiaSegment(mockUuid);

      expect(getContactList).toHaveBeenCalledWith(mockUuid);
      expect(result).toBeNull();
    });

    it('should return null when contact list is undefined', async () => {
      jest.mocked(getContactList).mockResolvedValueOnce({});

      const result = await fetchUiaSegment(mockUuid);

      expect(getContactList).toHaveBeenCalledWith(mockUuid);
      expect(result).toBeNull();
    });
  });

  describe('refreshSmartRule', () => {
    it('calls saveSmartRule with stringified segment rule', async () => {
      const segment = {
        id: 'segment-123',
        rule: { uuid: 'UIA', steps: [] },
      };
      jest.mocked(saveSmartRule).mockResolvedValueOnce({ success: true });

      await refreshSmartRule(segment);

      expect(saveSmartRule).toHaveBeenCalledWith({
        contact_list_id: 'segment-123',
        rule: JSON.stringify(segment.rule),
      });
    });

    it('propagates errors from saveSmartRule', async () => {
      const segment = { id: 'segment-123', rule: {} };
      const error = new Error('save failed');
      jest.mocked(saveSmartRule).mockRejectedValueOnce(error);

      await expect(refreshSmartRule(segment)).rejects.toBe(error);
    });
  });

  describe('updateSegmentConditions', () => {
    const mockSegmentId = 'segment-123';
    const rules = ['rule1', 'rule2'];

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('should update segment conditions successfully', async () => {
      const mockResponse = {
        data: { success: true, message: 'Conditions updated successfully' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      };

      jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse);
      const result = await updateSegmentConditions(mockSegmentId, rules);

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/smart-rule', {
        contact_list_id: mockSegmentId,
        rule: JSON.stringify(rules),
      });
      expect(result).toEqual(mockResponse);
      expect(updateContactList).not.toHaveBeenCalled();
    });

    it('persists builder_version as horizontal when requested for a segment without it', async () => {
      const mockResponse = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      };
      jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse);
      jest.mocked(updateContactList).mockResolvedValueOnce({ success: true });

      await updateSegmentConditions(mockSegmentId, rules, {
        builderVersion: 'horizontal',
        segment: {
          name: 'My Segment',
          description: 'Desc',
          metadata: { parent_segment_id: 99 },
          builder_version: null,
        },
      });

      expect(updateContactList).toHaveBeenCalledWith(mockSegmentId, {
        name: 'My Segment',
        description: 'Desc',
        builder_version: 'horizontal',
        metadata: {
          parent_segment_id: 99,
          builder_version: 'horizontal',
        },
      });
    });

    it('does not re-persist builder_version when segment is already horizontal', async () => {
      const mockResponse = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      };
      jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse);

      await updateSegmentConditions(mockSegmentId, rules, {
        builderVersion: 'horizontal',
        segment: {
          name: 'My Segment',
          builder_version: 'horizontal',
        },
      });

      expect(updateContactList).not.toHaveBeenCalled();
    });

    it('still resolves when builder_version persistence fails after rules save', async () => {
      const mockResponse = {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      };
      const metadataError = new Error('contact list update failed');
      jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse);
      jest.mocked(updateContactList).mockRejectedValueOnce(metadataError);
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      const result = await updateSegmentConditions(mockSegmentId, rules, {
        builderVersion: 'horizontal',
        segment: {
          name: 'My Segment',
          builder_version: null,
        },
      });

      expect(result).toEqual(mockResponse);
      expect(updateContactList).toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(
        'Rules saved but failed to persist builder_version as horizontal:',
        metadataError
      );

      warnSpy.mockRestore();
    });

    it('should reject with the AxiosError when authAxios fails', async () => {
      const errorData = {
        error: 'Invalid segment ID',
        code: 'INVALID_SEGMENT',
      };
      const axiosErr = axiosHttpErr(400, errorData);
      jest.mocked(authAxios.post).mockRejectedValueOnce(axiosErr);

      await expect(updateSegmentConditions(mockSegmentId, rules)).rejects.toBe(
        axiosErr
      );

      expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/smart-rule', {
        contact_list_id: mockSegmentId,
        rule: JSON.stringify(rules),
      });
      expect(updateContactList).not.toHaveBeenCalled();
    });
  });
});
