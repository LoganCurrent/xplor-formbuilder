import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import flushPromises from 'flush-promises';
import KeywordReplies from '@/components/Inbox/KeywordReplies.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const createKeywordReply = (overrides = {}) => ({
  id: 1,
  keyword: 'JOIN',
  reply_contact: 'Thanks for joining!',
  reply_inbound: 'Welcome! Thanks for reaching out.',
  ...overrides,
});

const mockKeywordReplies = [
  createKeywordReply(),
  createKeywordReply({
    id: 2,
    keyword: 'STOP',
    reply_contact: 'You have been unsubscribed',
    reply_inbound: 'We will stop sending you messages',
  }),
];

describe('KeywordReplies', () => {
  let mockMessage;
  let mockConfirm;

  const renderComponent = (storeOverrides = {}) => {
    mockMessage = jest.fn();
    mockConfirm = jest.fn().mockResolvedValue(true);

    const mocksOpts = createDefaultMocks(storeOverrides);

    return render(KeywordReplies, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
          $confirm: mockConfirm,
        },
      },
    });
  };

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('getKeywordReplies', () => {
    it('loads and displays keyword replies on mount', async () => {
      setupIntegrationsAuthAxiosGet({
        'keyword-replies': { keyword_replies: mockKeywordReplies },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('JOIN')).toBeTruthy();
      });
      expect(screen.getByText('STOP')).toBeTruthy();
      expect(screen.getByText('Thanks for joining!')).toBeTruthy();
      expect(screen.getByText('Welcome! Thanks for reaching out.')).toBeTruthy();
      expect(authAxios.get).toHaveBeenCalledWith('keyword-replies');
    });

    it('handles error when loading keyword replies fails', async () => {
      jest.mocked(authAxios.get).mockRejectedValueOnce('Failed to load');

      renderComponent();

      await flushPromises();

      expect(mockMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'Failed to load',
      });
    });
  });

  describe('saveKeywordReply', () => {
    it('creates a new keyword reply and refreshes the list', async () => {
      const user = userEvent.setup();
      let fetchCount = 0;

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': () => {
          fetchCount += 1;
          return fetchCount === 1
            ? { keyword_replies: [] }
            : {
                keyword_replies: [
                  createKeywordReply({
                    keyword: 'INFO',
                    reply_contact: 'Contact reply',
                    reply_inbound: 'Inbound reply',
                  }),
                ],
              };
        },
      });

      setupIntegrationsAuthAxiosPost({
        'keyword-replies': (_url, _config, body) => {
          return { message: 'Keyword reply saved successfully' };
        },
      });

      renderComponent();

      await flushPromises();

      const keywordInput = screen.getByPlaceholderText('Keyword');
      const contactReplyInput = screen.getByPlaceholderText(
        'Auto Reply for existing contacts'
      );
      const inboundReplyInput = screen.getByPlaceholderText(
        'Auto Reply for new contacts'
      );
      const saveButton = screen.getByRole('button', { name: /Save/i });

      await user.type(keywordInput, 'INFO');
      await user.type(contactReplyInput, 'Contact reply');
      await user.type(inboundReplyInput, 'Inbound reply');
      await user.click(saveButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('keyword-replies', {
          keyword: 'INFO',
          reply_contact: 'Contact reply',
          reply_inbound: 'Inbound reply',
        });
      });

      expect(mockMessage).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Keyword reply saved successfully' },
      });

      await waitFor(() => {
        expect(screen.getByText('INFO')).toBeTruthy();
      });
    });

    it('handles error when creating keyword reply fails', async () => {
      const user = userEvent.setup();

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': { keyword_replies: [] },
      });

      jest.mocked(authAxios.post).mockRejectedValueOnce('Failed to save');

      renderComponent();

      await flushPromises();

      const keywordInput = screen.getByPlaceholderText('Keyword');
      const contactReplyInput = screen.getByPlaceholderText(
        'Auto Reply for existing contacts'
      );
      const inboundReplyInput = screen.getByPlaceholderText(
        'Auto Reply for new contacts'
      );
      const saveButton = screen.getByRole('button', { name: /Save/i });

      await user.type(keywordInput, 'ERROR');
      await user.type(contactReplyInput, 'Contact');
      await user.type(inboundReplyInput, 'Inbound');
      await user.click(saveButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: 'Failed to save',
        });
      });
    });
  });

  describe('updateKeywordReply', () => {
    it('updates an existing keyword reply and refreshes the list', async () => {
      const user = userEvent.setup();
      let fetchCount = 0;

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': () => {
          fetchCount += 1;
          return fetchCount === 1
            ? { keyword_replies: [mockKeywordReplies[0]] }
            : {
                keyword_replies: [
                  createKeywordReply({
                    reply_contact: 'Updated contact reply',
                    reply_inbound: 'Updated inbound reply',
                  }),
                ],
              };
        },
      });

      setupIntegrationsAuthAxiosPut({
        'keyword-replies/1': { message: 'Keyword reply updated successfully' },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('JOIN')).toBeTruthy();
      });

      const editButton = screen.getByRole('button', { name: /Edit/i });
      await user.click(editButton);

      await flushPromises();

      const inputs = screen.getAllByRole('textbox');
      const contactReplyInput = inputs.find(
        (input) => input.value === 'Thanks for joining!'
      );
      const inboundReplyInput = inputs.find(
        (input) => input.value === 'Welcome! Thanks for reaching out.'
      );

      await user.clear(contactReplyInput);
      await user.type(contactReplyInput, 'Updated contact reply');
      await user.clear(inboundReplyInput);
      await user.type(inboundReplyInput, 'Updated inbound reply');

      const saveButtons = screen.getAllByRole('button', { name: /^Save$/i });
      const rowSaveButton = saveButtons.find((btn) => !btn.disabled);
      await user.click(rowSaveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith('keyword-replies/1', {
          reply_contact: 'Updated contact reply',
          reply_inbound: 'Updated inbound reply',
        });
      });

      expect(mockMessage).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Keyword reply updated successfully' },
      });

      await waitFor(() => {
        expect(screen.getByText('Updated contact reply')).toBeTruthy();
      });
    });

    it('handles error when updating keyword reply fails', async () => {
      const user = userEvent.setup();

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': { keyword_replies: [mockKeywordReplies[0]] },
      });

      jest.mocked(authAxios.put).mockRejectedValueOnce('Failed to update');

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('JOIN')).toBeTruthy();
      });

      const editButton = screen.getByRole('button', { name: /Edit/i });
      await user.click(editButton);

      await flushPromises();

      const saveButtons = screen.getAllByRole('button', { name: /^Save$/i });
      const rowSaveButton = saveButtons.find((btn) => !btn.disabled);
      await user.click(rowSaveButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: 'Failed to update',
        });
      });
    });
  });

  describe('deleteKeywordReply', () => {
    it('deletes a keyword reply and refreshes the list', async () => {
      const user = userEvent.setup();
      let fetchCount = 0;

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': () => {
          fetchCount += 1;
          return fetchCount === 1
            ? { keyword_replies: mockKeywordReplies }
            : { keyword_replies: [mockKeywordReplies[1]] };
        },
      });

      setupIntegrationsAuthAxiosDelete({
        'keyword-replies/1': { message: 'Keyword reply deleted successfully' },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('JOIN')).toBeTruthy();
      });

      const deleteButtons = screen.getAllByRole('button', { name: /Delete/i });
      await user.click(deleteButtons[0]);

      await waitFor(() => {
        expect(authAxios.delete).toHaveBeenCalledWith('keyword-replies/1');
      });

      expect(mockMessage).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Keyword reply deleted successfully' },
      });

      await waitFor(() => {
        expect(screen.queryByText('JOIN')).toBeFalsy();
      });
      expect(screen.getByText('STOP')).toBeTruthy();
    });

    it('handles error when deleting keyword reply fails', async () => {
      const user = userEvent.setup();

      setupIntegrationsAuthAxiosGet({
        'keyword-replies': { keyword_replies: [mockKeywordReplies[0]] },
      });

      jest.mocked(authAxios.delete).mockRejectedValueOnce('Failed to delete');

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('JOIN')).toBeTruthy();
      });

      const deleteButton = screen.getByRole('button', { name: /Delete/i });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: 'Failed to delete',
        });
      });
    });
  });
});
