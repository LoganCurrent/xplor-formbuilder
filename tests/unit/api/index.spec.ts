// @ts-nocheck — exercises legacy @/api barrel; heavy axios/window mocks.
import * as api from '@/api';
import pkceChallenge from 'pkce-challenge';
import mockAxios from 'jest-mock-axios';
import axios from 'axios';
import { get as getCookie, remove as removeCookie } from 'es-cookie';

jest.mock('pkce-challenge', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('es-cookie');

afterEach(() => {
  mockAxios.reset();
});

describe('api.buildLoginLink()', () => {
  beforeEach(() => {
    jest.resetModules();

    process.env.VUE_APP_AUTH_AUTHORIZE_URL = 'https://auth.amazoncognito.com';
    process.env.VUE_APP_AUTH_CLIENT_ID = 'clientId';
  });

  it('renders component that redirects to authorizer', () => {
    window.location.origin = 'http://localhost:3000';
    const codeChallenge = 'test';
    const codeVerifier = 'something';
    const state = 'stateVal';
    jest
      .mocked(pkceChallenge)
      .mockReturnValueOnce({
        code_challenge: codeChallenge,
        code_verifier: codeVerifier,
      })
      .mockReturnValueOnce({
        code_challenge: state,
      });

    const params = new URLSearchParams({
      client_id: process.env.VUE_APP_AUTH_CLIENT_ID as string,
      code_challenge_method: 'S256',
      code_challenge: codeChallenge,
      redirect_uri: `${window.location.origin}/callback`,
      response_type: 'code',
      state,
    });

    const url = api.buildLoginLink();
    expect(url).toBe(
      `${process.env.VUE_APP_AUTH_AUTHORIZE_URL}/oauth2/authorize?${params.toString()}`
    );
  });
});

describe('api.buildAuth0LoginLink()', () => {
  beforeEach(() => {
    jest.resetModules();

    process.env.VUE_APP_AUTH0_AUTHORIZE_URL = 'https://auth.auth0.com';
    process.env.VUE_APP_AUTH0_CLIENT_ID = 'clientId';
  });

  it('renders component that redirects to authorizer', () => {
    window.location.origin = 'http://localhost:3000';
    const codeChallenge = 'test';
    const codeVerifier = 'something';
    const state = 'stateVal';
    jest
      .mocked(pkceChallenge)
      .mockReturnValueOnce({
        code_challenge: codeChallenge,
        code_verifier: codeVerifier,
      })
      .mockReturnValueOnce({
        code_challenge: state,
      });

    const params = new URLSearchParams({
      client_id: process.env.VUE_APP_AUTH0_CLIENT_ID as string,
      scope: 'openid profile email',
      code_challenge_method: 'S256',
      code_challenge: codeChallenge,
      redirect_uri: `${window.location.origin}/callback`,
      response_type: 'code',
      state,
      organization: 'xplor-growth',
    });

    const url = api.buildAuth0LoginLink();
    expect(url).toBe(
      `${process.env.VUE_APP_AUTH0_AUTHORIZE_URL}/authorize?${params.toString()}`
    );
  });
});

describe('api.getToken()', () => {
  const apiUrl = 'http://theapi.com/api/';
  beforeEach(() => {
    process.env.VUE_APP_API_URL = apiUrl;
  });

  it('returns tokens when get resolves', async () => {
    const accessTokenValue = 'fjakgfkjafrhqh8';
    const refreshTokenValue = 'nbjnjiusgufnsgfs';
    mockAxios.get.mockResolvedValue({
      data: {
        accessToken: accessTokenValue,
        refreshToken: refreshTokenValue,
      },
    });

    const verifier = 'some-code-verifier';
    const state = 'some-state';
    jest
      .mocked(getCookie)
      .mockReturnValueOnce(verifier)
      .mockReturnValueOnce(state);

    const { accessToken, refreshToken } = await api.getToken(
      'code',
      'stateKey'
    );

    expect(getCookie).toHaveBeenNthCalledWith(1, 'xpl-auth-code-verifier');
    expect(removeCookie).toHaveBeenNthCalledWith(1, 'xpl-auth-code-verifier');

    expect(getCookie).toHaveBeenNthCalledWith(2, 'stateKey');
    expect(removeCookie).toHaveBeenNthCalledWith(2, 'stateKey');

    const params = new URLSearchParams({
      code: 'code',
      code_verifier: verifier,
      redirect_uri: `${window.location.origin}/callback`,
    });

    expect(mockAxios.get).toHaveBeenCalledWith(
      `${apiUrl}auth/callback?${params.toString()}`
    );
    expect(accessToken).toBe(accessTokenValue);
    expect(refreshToken).toBe(refreshTokenValue);
  });

  it('rejects with correct message when state is undefined', async () => {
    const verifier = 'some-code-verifier';
    jest.mocked(getCookie).mockReturnValueOnce(verifier);

    try {
      await api.getToken('code', 'stateKey');
    } catch (error) {
      expect(error).toMatchObject({
        message:
          'state was either not present or it did not match with stored state',
      });
    }
  });
});

describe('api.getAuth0Token()', () => {
  const apiUrl = 'http://theapi.com/api/';
  beforeEach(() => {
    process.env.VUE_APP_API_URL = apiUrl;
  });

  it('returns tokens when get resolves', async () => {
    const accessTokenValue = 'fjakgfkjafrhqh8';
    const refreshTokenValue = 'nbjnjiusgufnsgfs';
    mockAxios.get.mockResolvedValue({
      data: {
        accessToken: accessTokenValue,
        refreshToken: refreshTokenValue,
      },
    });

    const verifier = 'some-code-verifier';
    const state = 'some-state';
    jest
      .mocked(getCookie)
      .mockReturnValueOnce(verifier)
      .mockReturnValueOnce(state);

    const { accessToken, refreshToken } = await api.getAuth0Token(
      'code',
      'stateKey'
    );

    expect(getCookie).toHaveBeenNthCalledWith(1, 'xpl-auth-code-verifier');
    expect(removeCookie).toHaveBeenNthCalledWith(1, 'xpl-auth-code-verifier');

    expect(getCookie).toHaveBeenNthCalledWith(2, 'stateKey');
    expect(removeCookie).toHaveBeenNthCalledWith(2, 'stateKey');

    const params = new URLSearchParams({
      code: 'code',
      code_verifier: verifier,
      redirect_uri: `${window.location.origin}/callback`,
    });

    expect(mockAxios.get).toHaveBeenCalledWith(
      `${apiUrl}auth/v2/callback?${params.toString()}`
    );
    expect(accessToken).toBe(accessTokenValue);
    expect(refreshToken).toBe(refreshTokenValue);
  });

  it('rejects with correct message when state is undefined', async () => {
    const verifier = 'some-code-verifier';
    jest.mocked(getCookie).mockReturnValueOnce(verifier);

    try {
      await api.getAuth0Token('code', 'stateKey');
    } catch (error) {
      expect(error).toMatchObject({
        message:
          'state was either not present or it did not match with stored state',
      });
    }
  });
});

describe('api viewgroup processing', () => {
  it('retrives a view-group with given ID', async () => {
    const viewGroupID = 12;
    axios.get = jest.fn().mockReturnValueOnce({ data: 'some data' });
    await api.getViewGroup(viewGroupID);
    expect(axios.get).toBeCalledWith(`/view-group/${viewGroupID}`);
  });

  it('gets all the view groups', async () => {
    axios.get = jest.fn().mockReturnValueOnce({ data: 'some data' });
    await api.getAllViewGroup();
    expect(axios.get).toBeCalledWith('/view-group');
  });

  it('saves a given view group', async () => {
    const mockViewGroup = {
      view_group_name: 'peanuts',
    };
    axios.post = jest.fn().mockReturnValueOnce({ data: mockViewGroup });
    await api.saveViewGroup(mockViewGroup);
    expect(axios.post).toBeCalledWith('/view-group', mockViewGroup);
  });

  it('deletes a view-group', async () => {
    axios.delete = jest.fn().mockReturnValueOnce({ data: 'success' });
    const viewGroupID = 12;
    await api.deleteViewGroup(viewGroupID);
    expect(axios.delete).toBeCalledWith(`/view-group/${viewGroupID}`);
  });

  it('updates a view-group', async () => {
    const mockViewGroup = {
      view_group_name: 'cashews',
    };
    axios.patch = jest.fn().mockReturnValueOnce({ data: 'success' });
    const viewGroupID = 12;
    await api.updateViewGroup(viewGroupID, mockViewGroup);
    expect(axios.patch).toBeCalledWith(
      `/view-group/${viewGroupID}`,
      mockViewGroup
    );
  });

  it('gets campaigns for a given view group', async () => {
    const viewGroupID = 3456;
    axios.get = jest.fn().mockReturnValueOnce({ data: 'some data' });
    await api.getCampaignsForViewGroup(viewGroupID);
    expect(axios.get).toBeCalledWith(
      `/view-group/get-campaigns/${viewGroupID}`
    );
  });

  it('links a campaign for a given view group', async () => {
    const payload = {
      view_id: 3456,
      campaign_id: 1234,
    };
    axios.post = jest.fn().mockReturnValueOnce({ data: 'success' });
    await api.linkCampaignToViewGroup(payload);
    expect(axios.post).toBeCalledWith(`/view-group/link-campaigns/`, payload);
  });
});

describe('api.getContactMessages()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty conversation when contactId is "new-message"', async () => {
    const result = await api.getContactMessages('new-message', 10, 5);
    expect(result).toEqual({ conversation: [] });
    expect(mockAxios.get).not.toHaveBeenCalled();
  });

  it('calls API with empty pagination params when no limit/offset provided', async () => {
    const contactId = 123;
    const responseData = { conversation: [{ id: 1, text: 'hello' }] };
    mockAxios.get.mockResolvedValueOnce({ data: responseData });

    const result = await api.getContactMessages(contactId);

    expect(mockAxios.get).toHaveBeenCalledWith(`messages/${contactId}`, {
      params: {
        limit: undefined,
        offset: undefined,
      },
    });
    expect(result).toEqual(responseData);
  });

  it('calls API with pagination params when limit/offset provided', async () => {
    const contactId = 456;
    const responseData = { conversation: [{ id: 2, text: 'world' }] };
    mockAxios.get.mockResolvedValueOnce({ data: responseData });

    const result = await api.getContactMessages(contactId, 10, 2);

    expect(mockAxios.get).toHaveBeenCalledWith(`messages/${contactId}`, {
      params: { limit: 10, offset: 2 },
    });
    expect(result).toEqual(responseData);
  });
});

describe('api.getUnreadThreads()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls API with correct params and resolves with data', async () => {
    const responseData = { threads: [{ id: 1 }, { id: 2 }] };
    mockAxios.get.mockResolvedValueOnce({ data: responseData });
    const params = { limit: 10, offset: 2, is_read: false, search: 'foo' };
    const result = await api.getUnreadThreads(params);
    expect(mockAxios.get).toHaveBeenCalledWith('messages', {
      params: { limit: 10, offset: 2, is_read: false, search: 'foo' },
    });
    expect(result).toEqual(responseData);
  });

  it('omits search param if not provided', async () => {
    const responseData = { threads: [{ id: 1 }] };
    mockAxios.get.mockResolvedValueOnce({ data: responseData });
    const params = { limit: 5, offset: 1, is_read: false };
    await api.getUnreadThreads(params);
    expect(mockAxios.get).toHaveBeenCalledWith('messages', {
      params: { limit: 5, offset: 1, is_read: false },
    });
  });
});
