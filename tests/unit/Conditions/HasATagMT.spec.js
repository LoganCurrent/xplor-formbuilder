import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import HasATagMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/HasATagMT';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('HasATagMT.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/user-tags': {
        user_tags: [
          { id: 123, name: 'Employee - Personal Account' },
          { id: 345, name: 'Extra Care' },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('Renders enabled Save Condition button after all necessary informations are filled out', async () => {
    render(HasATagMT, {
      props: {
        condition: {
          id: 1234,
          uuid: 'finished-credit-package-uuid',
          name: 'Finished a Credit Package',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
      ...createDefaultMocks({
        state: {
          user: { current_account: { active_vendors: ['marianatek'] } },
        },
        featureFlags: { newCustomAutomationSegment: true },
      }),
    });

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    // "Has" is preselected (BooleanField)
    const hasControl = await screen.findByLabelText('Has');
    expect(hasControl).toBeChecked();

    // Click "Does not have" (use the control so the radio change fires in JSDOM)
    const doesNotHaveControl = await screen.findByLabelText('Does not have');
    fireEvent.click(doesNotHaveControl);

    await nextTick();

    // "Any of the following tags" is checked (MultiSelectField)
    const anyTagsControl = await screen.findByLabelText(
      'Any of the following tags'
    );
    expect(anyTagsControl).toBeChecked();
    expect(saveBtn).toBeDisabled();

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const employeeTag = await screen.findByText('Employee - Personal Account');
    expect(employeeTag).toBeInTheDocument();
    fireEvent.click(employeeTag);

    const selectedTags = await screen.findByText('Employee - Personal Account');
    expect(selectedTags).toBeInTheDocument();

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });
});
