import { mount } from '@vue/test-utils';
import axios from 'axios';
import AdminTemplates from '@/components/Settings/AdminTemplates.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('axios');
jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

describe('AdminTemplates.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = (data = {}) => {
    return mount(AdminTemplates, {
      ...mocksOpts,
      data() {
        return {
          type: 'full',
          mode: 'scheduled',
          purpose: null,
          suite: null,
          name: '',
          subject: '',
          pre_header: '',
          mjml: '',
          mjml_clean: null,
          response: '',
          affiliate: '',
          email_templates: [],
          purposes: [],
          suites: [],
          email_template: null,
          ...data,
        };
      },
      stubs: {
        BbCard: {
          template: '<div class="bb-card"><slot></slot></div>',
        },
        ApolloButton: {
          template:
            '<button @click="$emit(\'click\')"><slot></slot></button>',
        },
        ApolloSelect: {
          template: '<select></select>',
          props: ['modelValue', 'choices', 'placeholder'],
        },
        ApolloFilterableSelect: {
          template: '<select></select>',
          props: [
            'modelValue',
            'choices',
            'placeholder',
            'valueKey',
            'creatable',
            'createLabel',
          ],
        },
        BBForm: {
          template: '<form><slot></slot></form>',
        },
        BBFormItem: {
          template: '<div><slot></slot></div>',
        },
        BrandbotTable: {
          template: '<table><slot></slot></table>',
          props: ['data'],
        },
        BrandbotTableColumn: {
          template: '<td><slot></slot></td>',
          props: ['prop', 'label', 'width'],
        },
        EmailTemplateModal: true,
      },
    });
  };

  describe('template API integration', () => {
    it('fetches and renders template purposes on mount', async () => {
      const mockPurposes = [
        { id: 1, name: 'Welcome Email' },
        { id: 2, name: 'Follow Up' },
      ];

      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: mockPurposes },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('templates/purposes');
      expect(wrapper.vm.purposes).toEqual(mockPurposes);
      expect(wrapper.vm.purposeChoices).toEqual([
        { label: 'Welcome Email', value: mockPurposes[0] },
        { label: 'Follow Up', value: mockPurposes[1] },
      ]);
    });

    it('fetches and renders template suites on mount', async () => {
      const mockSuites = [
        { id: 1, name: 'Onboarding' },
        { id: 2, name: 'Retention' },
      ];

      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: mockSuites },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('templates/suites');
      expect(wrapper.vm.suites).toEqual(mockSuites);
      expect(wrapper.vm.suiteChoices).toEqual([
        { label: 'Onboarding', value: mockSuites[0] },
        { label: 'Retention', value: mockSuites[1] },
      ]);
    });

    it('fetches and renders all email templates on mount', async () => {
      const mockTemplates = [
        {
          id: 1,
          uuid: 'template-uuid-1',
          name: 'Welcome',
          type: 'full',
          mode: 'scheduled',
          subject: 'Welcome to our platform',
          pre_header_text: 'Get started today',
        },
        {
          id: 2,
          uuid: 'template-uuid-2',
          name: 'Follow Up',
          type: 'rich',
          mode: 'auto',
          subject: 'How are you?',
          pre_header_text: '',
        },
      ];

      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: mockTemplates },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('templates/all');
      expect(wrapper.vm.email_templates).toEqual(mockTemplates);
    });

    it('creates a new purpose via newEmailTemplate and updates the purposes list', async () => {
      const newPurpose = { id: 3, name: 'Promotional' };

      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      setupIntegrationsAuthAxiosPost({
        templates: (_url, _config, body) => {
          if (body.action === 'purpose') {
            return { model: { id: 3, name: body.name } };
          }
          return { message: 'Template created' };
        },
      });

      const wrapper = createWrapper();
      await flushPromises();

      await wrapper.vm.addPurpose('Promotional');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('templates', {
        action: 'purpose',
        name: 'Promotional',
      });
      expect(wrapper.vm.purpose).toEqual(newPurpose);
      expect(wrapper.vm.purposes).toContainEqual(newPurpose);
    });

    it('creates a new suite via newEmailTemplate and updates the suites list', async () => {
      const newSuite = { id: 4, name: 'Engagement' };

      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      setupIntegrationsAuthAxiosPost({
        templates: (_url, _config, body) => {
          if (body.action === 'suite') {
            return { model: { id: 4, name: body.name } };
          }
          return { message: 'Template created' };
        },
      });

      const wrapper = createWrapper();
      await flushPromises();

      await wrapper.vm.addSuite('Engagement');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('templates', {
        action: 'suite',
        name: 'Engagement',
      });
      expect(wrapper.vm.suite).toEqual(newSuite);
      expect(wrapper.vm.suites).toContainEqual(newSuite);
    });

    it('creates a new template via newEmailTemplate and shows success message', async () => {
      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      setupIntegrationsAuthAxiosPost({
        templates: (_url, _config, body) => {
          if (body.action === 'template') {
            return { message: 'Template created successfully' };
          }
          return { model: {} };
        },
      });

      const wrapper = createWrapper({
        type: 'full',
        mode: 'scheduled',
        purpose: { id: 1 },
        suite: { id: 2 },
        name: 'Test Template',
        subject: 'Test Subject',
        pre_header: 'Test Pre-header',
        mjml_clean: { mjml: { tagName: 'mjml', children: [] } },
      });
      await flushPromises();

      const event = {
        srcElement: { disabled: false },
      };
      await wrapper.vm.save(event);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'templates',
        expect.objectContaining({
          action: 'template',
          type: 'full',
          mode: 'scheduled',
          email_purpose_id: 1,
          email_suite_id: 2,
          name: 'Test Template',
          subject: 'Test Subject',
          pre_header: 'Test Pre-header',
        })
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Saved',
      });
      expect(wrapper.vm.name).toBe('');
      expect(wrapper.vm.subject).toBe('');
      expect(wrapper.vm.pre_header).toBe('');
      expect(wrapper.vm.mjml).toBe('');
    });
  });

  describe('convertMJMLtoJSON via mjmlEdited', () => {
    it('calls convertMJMLtoJSON and sets mjml_clean when mjml is entered', async () => {
      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper();
      await flushPromises();

      const mockResponse = {
        json: { tagName: 'mjml', children: [] },
        html: '<html><body></body></html>',
      };

      jest.mocked(axios.post).mockResolvedValueOnce({
        data: mockResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });

      await wrapper.setData({
        type: 'full',
        mjml: '<mjml><mj-body></mj-body></mjml>',
      });

      await wrapper.vm.mjmlEdited();
      await flushPromises();

      expect(axios.post).toHaveBeenCalledWith(
        'https://mooryn6f85.execute-api.us-east-1.amazonaws.com/production/mjml-json',
        { payload: '<mjml><mj-body></mj-body></mjml>' }
      );
      expect(wrapper.vm.mjml_clean).toEqual(mockResponse);
      expect(wrapper.vm.response).toEqual(mockResponse);
    });

    it('handles convertMJMLtoJSON errors and sets response', async () => {
      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper();
      await flushPromises();

      const errorData = { message: 'Invalid MJML syntax' };
      jest.mocked(axios.post).mockRejectedValueOnce({
        response: { data: errorData },
      });

      await wrapper.setData({
        type: 'full',
        mjml: '<mjml><invalid></mjml>',
      });

      await wrapper.vm.mjmlEdited();
      await flushPromises();

      expect(axios.post).toHaveBeenCalledWith(
        'https://mooryn6f85.execute-api.us-east-1.amazonaws.com/production/mjml-json',
        { payload: '<mjml><invalid></mjml>' }
      );
      expect(wrapper.vm.response).toEqual(errorData);
    });

    it('skips conversion when type is rich', async () => {
      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper();
      await flushPromises();

      await wrapper.setData({
        type: 'rich',
        mjml: '<div>Some HTML</div>',
      });

      await wrapper.vm.mjmlEdited();
      await flushPromises();

      expect(axios.post).not.toHaveBeenCalled();
      expect(wrapper.vm.mjml_clean).toBe(true);
    });

    it('clears mjml_clean when mjml is empty', async () => {
      setupIntegrationsAuthAxiosGet({
        'templates/all': { templates: [] },
        'templates/purposes': { purposes: [] },
        'templates/suites': { suites: [] },
      });

      const wrapper = createWrapper({ mjml_clean: 'some value' });
      await flushPromises();

      await wrapper.setData({
        type: 'full',
        mjml: '',
      });

      await wrapper.vm.mjmlEdited();
      await flushPromises();

      expect(axios.post).not.toHaveBeenCalled();
      expect(wrapper.vm.mjml_clean).toBe(null);
      expect(wrapper.vm.response).toBe('');
    });
  });
});
