import {
  BrandbotBridgeConditionsAdapter,
  ApiError,
} from './brandbot-bridge-conditions.adapter';
import type { MultiselectStepSchema } from '@xplortech/xhb-embed';
import authAxios from '../api/AuthAxios';

jest.mock('../api/AuthAxios');

function multiselectStep(
  overrides: Partial<MultiselectStepSchema> &
    Pick<MultiselectStepSchema, 'name' | 'external_id' | 'api_url'>
): MultiselectStepSchema {
  return {
    type: 'multiselect',
    step: 1,
    prefix: '',
    metadata: {
      cdp_configuration: { data_property: 'test' },
    },
    default: { option: 'any_of' },
    ...overrides,
  };
}

describe('BrandbotBridgeConditionsAdapter', () => {
  let adapter: BrandbotBridgeConditionsAdapter;
  const mockAuthAxios = authAxios as jest.Mocked<typeof authAxios>;

  beforeEach(() => {
    adapter = new BrandbotBridgeConditionsAdapter();
    jest.clearAllMocks();
  });

  describe('getConditionOptions', () => {
    it('should fetch and filter condition options successfully', async () => {
      const mockResponse = {
        data: {
          data: [
            {
              template_uuid: 'uuid-1',
              version_uuid: 'v1',
              category_id: 1,
              name: 'Condition 1',
            },
            {
              template_uuid: 'uuid-2',
              version_uuid: 'N/A',
              category_id: 2,
              name: 'Condition 2',
            },
            {
              template_uuid: 'uuid-3',
              version_uuid: 'v3',
              category_id: null,
              name: 'Condition 3',
            },
          ],
        },
      };

      mockAuthAxios.put.mockResolvedValue(mockResponse);

      const result = await adapter.getConditionOptions();

      expect(mockAuthAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/conditions/list/active',
      });

      expect(result).toHaveLength(2);
      expect(result[0].version_uuid).not.toBe('N/A');
      expect(result[1].category_id).toBeNull();
    });

    it('should coerce category_id values correctly', async () => {
      const mockResponse = {
        data: {
          data: [
            {
              template_uuid: 'uuid-1',
              version_uuid: 'v1',
              category_id: '123',
            },
            {
              template_uuid: 'uuid-2',
              version_uuid: 'v2',
              category_id: null,
            },
            {
              template_uuid: 'uuid-3',
              version_uuid: 'v3',
              category_id: 'null',
            },
            {
              template_uuid: 'uuid-4',
              version_uuid: 'v4',
              category_id: '',
            },
          ],
        },
      };

      mockAuthAxios.put.mockResolvedValue(mockResponse);

      const result = await adapter.getConditionOptions();

      expect(result[0].category_id).toBe(123);
      expect(result[1].category_id).toBeNull();
      expect(result[2].category_id).toBeNull();
      expect(result[3].category_id).toBeNull();
    });

    it('should throw ApiError when response structure is invalid', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: { data: null },
      });

      await expect(adapter.getConditionOptions()).rejects.toThrow(ApiError);
      await expect(adapter.getConditionOptions()).rejects.toThrow(
        'Invalid response structure from bridge/core-api'
      );
    });

    it('should throw ApiError on network failure', async () => {
      mockAuthAxios.put.mockRejectedValue(
        new Error('Network error') as Error & {
          response?: { status: number };
        }
      );

      await expect(adapter.getConditionOptions()).rejects.toThrow(ApiError);
      await expect(adapter.getConditionOptions()).rejects.toThrow(
        'Failed to fetch condition options'
      );
    });

    it('should preserve ApiError when thrown', async () => {
      const customError = new ApiError('HTTP_ERROR', 'Custom error', {
        status: 500,
      });
      mockAuthAxios.put.mockRejectedValue(customError);

      await expect(adapter.getConditionOptions()).rejects.toThrow(customError);
    });
  });

  describe('getConditionCategories', () => {
    it('should fetch and unwrap condition categories successfully', async () => {
      const mockResponse = {
        data: {
          data: {
            condition_categories: [
              { id: 1, name: 'Category 1', description: 'Description 1' },
              { id: '2', name: 'Category 2', description: 'Description 2' },
            ],
          },
        },
      };

      mockAuthAxios.put.mockResolvedValue(mockResponse);

      const result = await adapter.getConditionCategories();

      expect(mockAuthAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint: '/vendor-core/v1/condition-categories',
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(1);
      expect(result[1].id).toBe(2);
    });

    it('should coerce id values correctly', async () => {
      const mockResponse = {
        data: {
          data: {
            condition_categories: [
              { id: '123', name: 'Category 1', description: 'Desc 1' },
              { id: 456, name: 'Category 2', description: 'Desc 2' },
              { id: 'abc', name: 'Category 3', description: 'Desc 3' },
            ],
          },
        },
      };

      mockAuthAxios.put.mockResolvedValue(mockResponse);

      const result = await adapter.getConditionCategories();

      expect(result[0].id).toBe(123);
      expect(result[1].id).toBe(456);
      // Category.id is number in the XHB contract; non-numeric ids coerce to 0.
      expect(result[2].id).toBe(0);
    });

    it('should return empty array when condition_categories is missing', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: { data: {} },
      });

      const result = await adapter.getConditionCategories();

      expect(result).toEqual([]);
    });

    it('should throw ApiError when condition_categories is not an array', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: { data: { condition_categories: 'invalid' } },
      });

      await expect(adapter.getConditionCategories()).rejects.toThrow(ApiError);
      await expect(adapter.getConditionCategories()).rejects.toThrow(
        'Invalid response structure from bridge/core-api'
      );
    });

    it('should throw ApiError on network failure', async () => {
      const error = new Error('Network error') as Error & {
        response?: { status: number };
      };
      error.response = { status: 500 };
      mockAuthAxios.put.mockRejectedValue(error);

      await expect(adapter.getConditionCategories()).rejects.toThrow(ApiError);
      await expect(adapter.getConditionCategories()).rejects.toThrow(
        'Failed to fetch condition categories'
      );
    });
  });

  describe('getConditionTemplate', () => {
    it('should fetch condition template successfully', async () => {
      const mockTemplate = {
        condition_template: { uuid: 'template-uuid' },
        condition_template_version: { uuid: 'version-uuid' },
      };

      mockAuthAxios.put.mockResolvedValue({
        data: { data: mockTemplate },
      });

      const result = await adapter.getConditionTemplate({
        templateUuid: 'template-uuid',
        versionUuid: 'version-uuid',
      });

      expect(mockAuthAxios.put).toHaveBeenCalledWith('bridge/core-api', {
        endpoint:
          '/vendor-core/v1/conditions/template-uuid/version/version-uuid',
        templateUuid: 'template-uuid',
      });

      expect(result).toEqual(mockTemplate);
    });

    it('should throw ApiError when no data is returned', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: { data: null },
      });

      await expect(
        adapter.getConditionTemplate({
          templateUuid: 'test-uuid',
          versionUuid: 'version-uuid',
        })
      ).rejects.toThrow(ApiError);
      await expect(
        adapter.getConditionTemplate({
          templateUuid: 'test-uuid',
          versionUuid: 'version-uuid',
        })
      ).rejects.toThrow('No template data returned from bridge/core-api');
    });

    it('should throw ApiError with template and version UUIDs in message on failure', async () => {
      mockAuthAxios.put.mockRejectedValue(new Error('Network error'));

      await expect(
        adapter.getConditionTemplate({
          templateUuid: 'my-template-uuid',
          versionUuid: 'my-version-uuid',
        })
      ).rejects.toThrow(ApiError);
      await expect(
        adapter.getConditionTemplate({
          templateUuid: 'my-template-uuid',
          versionUuid: 'my-version-uuid',
        })
      ).rejects.toThrow(
        'Failed to fetch condition template: my-template-uuid/my-version-uuid'
      );
    });
  });

  describe('getMultiselectOptions', () => {
    it('should fetch multiselect options successfully', async () => {
      const mockOptions = [
        { id: 1, name: 'Option 1' },
        { id: 2, name: 'Option 2' },
      ];

      mockAuthAxios.put.mockResolvedValue({
        data: mockOptions,
      });

      const step = multiselectStep({
        name: 'test-step',
        external_id: 'ext-123',
        api_url: '/api/options',
      });

      const result = await adapter.getMultiselectOptions(step, 'template-uuid');

      expect(mockAuthAxios.put).toHaveBeenCalledWith(
        'bridge/condition-options',
        {
          name: 'test-step',
          external_id: 'ext-123',
          api_url: '/api/options',
          templateUuid: 'template-uuid',
        }
      );

      // XHB keys slideout checkboxes on `value`; BrandBot API only has id/name.
      expect(result).toEqual([
        { id: 1, name: 'Option 1', value: 1 },
        { id: 2, name: 'Option 2', value: 2 },
      ]);
    });

    it('preserves an existing value field on multiselect options', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: [{ id: 1, name: 'Option 1', value: 'custom-1' }],
      });

      const result = await adapter.getMultiselectOptions(
        multiselectStep({ name: 'test', external_id: 'ext', api_url: '/api' }),
        'uuid'
      );

      expect(result).toEqual([{ id: 1, name: 'Option 1', value: 'custom-1' }]);
    });

    it('falls back to name when id is missing', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: [{ name: 'Value 1' }],
      });

      const result = await adapter.getMultiselectOptions(
        multiselectStep({ name: 'test', external_id: 'ext', api_url: '/api' }),
        'uuid'
      );

      expect(result).toEqual([{ id: 0, name: 'Value 1', value: 'Value 1' }]);
    });

    it('should return empty array when response data is null', async () => {
      mockAuthAxios.put.mockResolvedValue({
        data: null,
      });

      const step = multiselectStep({
        name: 'test',
        external_id: 'ext',
        api_url: '/api',
      });

      const result = await adapter.getMultiselectOptions(step, 'uuid');

      expect(result).toEqual([]);
    });

    it('should throw ApiError on network failure', async () => {
      mockAuthAxios.put.mockRejectedValue(new Error('Network error'));

      const step = multiselectStep({
        name: 'test',
        external_id: 'ext',
        api_url: '/api',
      });

      await expect(adapter.getMultiselectOptions(step, 'uuid')).rejects.toThrow(
        ApiError
      );
      await expect(adapter.getMultiselectOptions(step, 'uuid')).rejects.toThrow(
        'Failed to fetch multiselect options'
      );
    });
  });

  describe('getCategorizedConditions', () => {
    it('should merge conditions with categories including null category', async () => {
      const mockConditions = [
        {
          template_uuid: 'uuid-1',
          version_uuid: 'v1',
          category_id: 1,
          name: 'Condition 1',
        },
        {
          template_uuid: 'uuid-2',
          version_uuid: 'v2',
          category_id: null,
          name: 'Condition 2',
        },
      ];

      const mockCategories = [
        { id: 1, name: 'Cat 1', description: 'Description 1' },
      ];

      mockAuthAxios.put
        .mockResolvedValueOnce({ data: { data: mockConditions } })
        .mockResolvedValueOnce({
          data: { data: { condition_categories: mockCategories } },
        });

      const result = await adapter.getCategorizedConditions();

      expect(result.categories['1']).toEqual({
        category: 'Cat 1',
        category_info: 'Description 1',
      });

      expect(result.categories['null']).toEqual({
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      });

      expect(result.conditions['uuid-1']).toMatchObject({
        template_uuid: 'uuid-1',
        category: 'Cat 1',
        category_info: 'Description 1',
      });

      expect(result.conditions['uuid-2']).toMatchObject({
        template_uuid: 'uuid-2',
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      });
    });

    it('should omit categories that have no conditions', async () => {
      const mockConditions = [
        {
          template_uuid: 'uuid-1',
          version_uuid: 'v1',
          category_id: 1,
          name: 'Condition 1',
        },
      ];

      const mockCategories = [
        { id: 1, name: 'Cat 1', description: 'Description 1' },
        { id: 4, name: 'Prospects', description: 'Empty category' },
        { id: 5, name: 'Members', description: 'Also empty' },
      ];

      mockAuthAxios.put
        .mockResolvedValueOnce({ data: { data: mockConditions } })
        .mockResolvedValueOnce({
          data: { data: { condition_categories: mockCategories } },
        });

      const result = await adapter.getCategorizedConditions();

      expect(result.categories['1']).toBeDefined();
      expect(result.categories['4']).toBeUndefined();
      expect(result.categories['5']).toBeUndefined();
      expect(result.categories['null']).toBeUndefined();
    });

    it('should handle condition with unknown category_id', async () => {
      const mockConditions = [
        {
          template_uuid: 'uuid-1',
          version_uuid: 'v1',
          category_id: 999,
          name: 'Condition 1',
        },
      ];

      const mockCategories = [
        { id: 1, name: 'Cat 1', description: 'Description 1' },
      ];

      mockAuthAxios.put
        .mockResolvedValueOnce({ data: { data: mockConditions } })
        .mockResolvedValueOnce({
          data: { data: { condition_categories: mockCategories } },
        });

      const result = await adapter.getCategorizedConditions();

      expect(result.conditions['uuid-1']).toMatchObject({
        template_uuid: 'uuid-1',
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      });
      expect(result.categories['null']).toBeDefined();
      expect(result.categories['1']).toBeUndefined();
    });

    it('should throw error when API calls fail', async () => {
      mockAuthAxios.put.mockRejectedValue(new Error('Network error'));

      await expect(adapter.getCategorizedConditions()).rejects.toThrow();
    });
  });

  describe('ApiError', () => {
    it('should create ApiError with all properties', () => {
      const error = new ApiError('HTTP_ERROR', 'Test error', {
        status: 404,
        error: { foo: 'bar' },
      });

      expect(error.message).toBe('Test error');
      expect(error.type).toBe('HTTP_ERROR');
      expect(error.status).toBe(404);
      expect(error.error).toEqual({ foo: 'bar' });
      expect(error.name).toBe('ApiError');
    });

    it('should create ApiError without optional properties', () => {
      const error = new ApiError('NETWORK_ERROR', 'Test error');

      // Package ApiError replaces NETWORK_ERROR messages with connectivity copy.
      expect(error.message).toBe(
        'The server is unreachable or taking too long to respond.'
      );
      expect(error.type).toBe('NETWORK_ERROR');
      expect(error.status).toBeUndefined();
      expect(error.error).toBeUndefined();
    });
  });
});
