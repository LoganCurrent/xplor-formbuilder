import { fireEvent, render, screen } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import NameCampaignModal from '@/components/Campaigns/NameCampaignModal.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('NameCampaignModal.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      campaigns: {
        message: 'Campaign created!',
        campaign: { id: 42, uuid: 'campaign-uuid' },
      },
      'campaign-folders/link': { message: 'Linked' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderModal = (props = {}) =>
    render(NameCampaignModal, {
      ...mocksOpts,
      propsData: props,
    });

  const submitCampaign = async (props = {}) => {
    renderModal(props);
    const nameInput = screen.getByLabelText('Name');
    await fireEvent.update(nameInput, 'New Automation');
    await fireEvent.click(screen.getByText('Create'));
    await flushPromises();
  };

  it('creates a campaign via authAxios when Create is clicked', async () => {
    await submitCampaign();

    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns',
      expect.objectContaining({
        name: 'New Automation',
        type: 'auto',
      })
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Campaign created!',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
      '/campaigns/campaign-uuid'
    );
  });

  it('links the new campaign to the active folder via authAxios', async () => {
    await submitCampaign({ folderId: 5 });

    expect(authAxios.post).toHaveBeenCalledWith('campaign-folders/link', {
      campaign_ids: [42],
      campaign_folder_id: 5,
    });
    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns',
      expect.objectContaining({ name: 'New Automation' })
    );
  });

  it('still completes creation when folder linking fails', async () => {
    setupIntegrationsAuthAxiosPost({
      campaigns: {
        message: 'Campaign created!',
        campaign: { id: 42, uuid: 'campaign-uuid' },
      },
      'campaign-folders/link': () => {
        throw new Error('Unable to link campaign');
      },
    });

    await submitCampaign({ folderId: 5 });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'warning',
      message: expect.any(Error),
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Campaign created!',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
      '/campaigns/campaign-uuid'
    );
  });
});
