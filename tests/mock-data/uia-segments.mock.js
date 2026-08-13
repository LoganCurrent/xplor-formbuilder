import { generateConditionPayload } from '@/api/uia-segments.api';

export class UiaSegmentsMock {
  /**
   * Mock conditions data structure
   * Key: condition UUID, Value: condition metadata
   */
  static get conditions() {
    return {
      'condition-1': {
        name: 'Email Equals',
        category_id: 'email',
        category: 'Email',
        template_uuid: 'template-1',
        version_uuid: 'version-1',
      },
      'condition-2': {
        name: 'Age Greater Than',
        category_id: 'demographics',
        category: 'Demographics',
        template_uuid: 'template-2',
        version_uuid: 'version-2',
      },
      'condition-3': {
        name: 'Email Contains',
        category_id: 'email',
        category: 'Email',
        template_uuid: 'template-3',
        version_uuid: 'version-3',
      },
      'condition-4': {
        name: 'First Name Contains',
        category_id: 'profile',
        category: 'Profile',
        template_uuid: 'template-4',
        version_uuid: 'version-4',
      },
      'condition-5': {
        name: 'Last Name Contains',
        category_id: 'profile',
        category: 'Profile',
        template_uuid: 'template-5',
        version_uuid: 'version-5',
      },
      'condition-6': {
        name: 'Prospect Condition',
        category_id: 'behavior',
        category: 'Behavior',
        template_uuid: 'template-6',
        version_uuid: 'version-6',
      },
      'condition-7': {
        name: 'Customer Condition',
        category_id: 'behavior',
        category: 'Behavior',
        template_uuid: 'template-7',
        version_uuid: 'version-7',
      },
      'condition-8': {
        name: 'Uncategorized Condition',
        category_id: null,
        category: 'Uncategorized',
        template_uuid: 'template-8',
        version_uuid: 'version-8',
      },
    };
  }

  /**
   * Mock categories data structure
   * Key: category ID, Value: category metadata
   */
  static get categories() {
    return {
      email: {
        category: 'Email',
        category_info: 'Email related conditions',
      },
      demographics: {
        category: 'Demographics',
        category_info: 'Demographic conditions',
      },
      profile: {
        category: 'Profile',
        category_info: 'Profile related conditions',
      },
      behavior: {
        category: 'Behavior',
        category_info: 'Behavioral conditions',
      },
      null: {
        category: 'Uncategorized',
        category_info: 'Uncategorized conditions',
      },
    };
  }

  /**
   * Mock condition templates data structure
   * Key: template UUID, Value: condition template with version
   */
  static get conditionTemplates() {
    return {
      'template-1': {
        condition_template: {
          uuid: 'template-1',
          name: 'Email Equals',
        },
        condition_template_version: {
          uuid: 'version-1',
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'email_field',
              name: 'Email Field',
              prefix: 'Email having field',
              suffix: 'as a suffix',
              options: [
                {
                  option_id: 'email',
                  name: 'Email Address',
                  display_name: 'Email Address',
                },
                {
                  option_id: 'subject',
                  name: 'Subject Line',
                  display_name: 'Subject Line',
                },
              ],
              default: { option_id: 'email' },
            },
          ],
        },
      },
      'template-2': {
        condition_template: {
          uuid: 'template-2',
          name: 'Age Greater Than',
        },
        condition_template_version: {
          uuid: 'version-2',
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'age_field',
              name: 'Age Field',
              prefix: 'Age input is of type',
              suffix: 'years',
              options: [
                { option_id: 'age', name: 'Age', display_name: 'Age' },
                {
                  option_id: 'birth_year',
                  name: 'Birth Year',
                  display_name: 'Birth Year',
                },
              ],
              default: { option_id: 'age' },
            },
          ],
        },
      },
      'template-3': {
        condition_template: {
          uuid: 'template-3',
          name: 'Email Contains',
        },
        condition_template_version: {
          uuid: 'version-3',
          steps: [
            {
              type: 'count',
              step: 1,
              external_id: 'email_contains_field',
              name: 'Email Contains Field',
              prefix: 'Email contains',
              suffix: 'characters',
              default: {
                option: 'contains',
                value: [''],
              },
            },
          ],
        },
      },
      'template-4': {
        condition_template: {
          uuid: 'template-4',
          name: 'First Name Contains',
        },
        condition_template_version: {
          uuid: 'version-4',
          steps: [
            {
              type: 'multiselect',
              step: 1,
              external_id: 'first_name_field',
              name: 'First Name Field',
              prefix: 'First name contains',
              suffix: null,
              default: {
                option: 'contains',
                value: [],
              },
            },
          ],
        },
      },
      'template-5': {
        condition_template: {
          uuid: 'template-5',
          name: 'Last Name Contains',
        },
        condition_template_version: {
          uuid: 'version-5',
          steps: [
            {
              type: 'timeframe',
              step: 1,
              external_id: 'last_name_timeframe',
              name: 'Last Name Timeframe',
              prefix: 'Last name updated within',
              suffix: 'days',
              default: {
                option: 'within_days',
                value: [30, null],
              },
            },
          ],
        },
      },
      'template-6': {
        condition_template: {
          uuid: 'template-6',
          name: 'Prospect Condition',
        },
        condition_template_version: {
          uuid: 'version-6',
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'prospect_status',
              name: 'Prospect Status',
              prefix: 'Contact is a',
              suffix: null,
              options: [
                {
                  option_id: 'prospect',
                  name: 'Prospect',
                  display_name: 'Prospect',
                },
                {
                  option_id: 'lead',
                  name: 'Lead',
                  display_name: 'Lead',
                },
              ],
              default: { option_id: 'prospect' },
            },
          ],
        },
      },
      'template-7': {
        condition_template: {
          uuid: 'template-7',
          name: 'Customer Condition',
        },
        condition_template_version: {
          uuid: 'version-7',
          steps: [
            {
              type: 'radio',
              step: 1,
              external_id: 'customer_status',
              name: 'Customer Status',
              prefix: 'Contact is a',
              suffix: null,
              options: [
                {
                  option_id: 'customer',
                  name: 'Customer',
                  display_name: 'Customer',
                },
                {
                  option_id: 'member',
                  name: 'Member',
                  display_name: 'Member',
                },
              ],
              default: { option_id: 'customer' },
            },
          ],
        },
      },
      'template-8': {
        condition_template: {
          uuid: 'template-8',
          name: 'Uncategorized Condition',
        },
        condition_template_version: {
          uuid: 'version-8',
          steps: [
            {
              type: 'count',
              step: 1,
              external_id: 'uncategorized_field',
              name: 'Uncategorized Field',
              prefix: null,
              suffix: 'items',
              default: {
                option: 'equals',
                value: [1],
              },
            },
          ],
        },
      },
    };
  }

  /**
   * Get a specific condition template by template UUID
   * @param {string} templateUuid - The template UUID to retrieve
   * @returns {Object|null} The condition template or null if not found
   */
  static getConditionTemplate(templateUuid) {
    return this.conditionTemplates[templateUuid] || null;
  }

  /**
   * Get a specific condition by condition UUID
   * @param {string} conditionUuid - The condition UUID to retrieve
   * @returns {Object|null} The condition or null if not found
   */
  static getCondition(conditionUuid) {
    return this.conditions[conditionUuid] || null;
  }

  /**
   * Get a specific category by category ID
   * @param {string} categoryId - The category ID to retrieve
   * @returns {Object|null} The category or null if not found
   */
  static getCategory(categoryId) {
    return this.categories[categoryId] || null;
  }

  /**
   * Mock generated condition payload structure
   * Uses the actual generateConditionPayload function for template-1
   */
  static get generatedCondition() {
    return this.generateConditionPayload('template-1');
  }

  /**
   * Generate a mock condition payload for a specific template
   * Uses the actual generateConditionPayload function from the API
   * @param {string} templateUuid - The template UUID to generate payload for
   * @returns {Object} Generated condition payload
   */
  static generateConditionPayload(templateUuid) {
    const template = this.getConditionTemplate(templateUuid);
    if (!template) {
      throw new Error(`Template ${templateUuid} not found`);
    }

    return generateConditionPayload(template);
  }

  /**
   * Mock segment data structure
   */
  static get segment() {
    return {
      uuid: 'segment-uuid-123',
      name: 'Test Segment',
      description: 'A test segment for unit testing',
      conditions: [],
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };
  }

  /**
   * Mock rule structure for condition builder
   */
  static createRule(conditionUuid = null) {
    return {
      uid: Math.random().toString(36).substring(2, 10),
      condition: conditionUuid
        ? {
            vendor_condition_template_uuid: conditionUuid,
            vendor_condition_template_version_uuid:
              this.getCondition(conditionUuid)?.version_uuid || null,
            steps: [],
          }
        : null,
    };
  }

  /**
   * Mock rule with complete condition data
   */
  static createRuleWithCondition(conditionUuid, steps = []) {
    const condition = this.getCondition(conditionUuid);
    if (!condition) {
      throw new Error(`Condition ${conditionUuid} not found`);
    }

    return {
      uid: Math.random().toString(36).substring(2, 10),
      condition: {
        vendor_condition_template_uuid: conditionUuid,
        vendor_condition_template_version_uuid: condition.version_uuid,
        steps:
          steps.length > 0
            ? steps
            : [
                {
                  type: 'radio',
                  step: 1,
                  external_id: 'default_field',
                  selected_option: {
                    option_id: 'default',
                    name: 'Default Option',
                  },
                },
              ],
      },
    };
  }
}

export default UiaSegmentsMock;
