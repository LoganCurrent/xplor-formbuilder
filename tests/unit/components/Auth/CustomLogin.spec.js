import { mount } from '@vue/test-utils';
import * as api from '@/api';
import CustomLogin from '@/components/Auth/CustomLogin.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  buildLoginLink: jest.fn(),
  buildAuth0LoginLink: jest.fn(),
}));

// Let async `mounted` (the Bridge login gate awaits before redirecting) settle.
const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  // `window.location.assign` is a shared global mock; reset call history so
  // per-test assertions do not see redirects from earlier cases.
  window.location.assign.mockClear?.();
});

afterEach(() => {
  delete window.XplBridge;
});

describe('CustomLogin.vue auth0 FF off', () => {
  it('renders component that redirects to authorizer', async () => {
    const mockLoginLink = 'https://auth.amazoncognito.com/authorize';
    api.buildLoginLink.mockReturnValue(mockLoginLink);

    const mocksOpts = createDefaultMocks({
      featureFlags: { useAuth0Authentication: false },
    });
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();

    const wrapper = mount(CustomLogin, {
      ...mocksOpts,
    });
    await flushPromises();

    expect(wrapper.element.querySelector('.bb-loader')).toBeTruthy();
    expect(wrapper.element.textContent).toContain('Please Wait...');
    expect(window.location.assign).toBeCalledWith(mockLoginLink);
  });
});

describe('CustomLogin.vue auth0 FF on', () => {
  it('renders component that redirects to authorizer', async () => {
    const mockLoginLink = 'https://auth.auth0.com/authorize';
    api.buildAuth0LoginLink.mockReturnValue(mockLoginLink);

    const mocksOpts = createDefaultMocks({
      featureFlags: { useAuth0Authentication: true },
    });
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();

    const wrapper = mount(CustomLogin, {
      ...mocksOpts,
    });
    await flushPromises();

    expect(wrapper.element.querySelector('.bb-loader')).toBeTruthy();
    expect(wrapper.element.textContent).toContain('Please Wait...');
    expect(window.location.assign).toBeCalledWith(mockLoginLink);
  });
});

describe('CustomLogin.vue Bridge login gate (T7 — BTQ2-125)', () => {
  it('skips the OAuth redirect when embedded with bridgeSignInHandoff on', async () => {
    // Embedded host with a handshake-capable SDK (`onToken` present) is the
    // exact signal the gate defers on.
    window.XplBridge = { ready: jest.fn(), onToken: jest.fn() };
    api.buildLoginLink.mockReturnValue(
      'https://auth.amazoncognito.com/authorize'
    );

    const mocksOpts = createDefaultMocks({
      featureFlags: {
        useAuth0Authentication: false,
        bridgeSignInHandoff: true,
      },
    });
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();

    mount(CustomLogin, { ...mocksOpts });
    await flushPromises();

    // Bridge owns login: no OAuth redirect and no fallback router navigation.
    expect(window.location.assign).not.toHaveBeenCalled();
    expect(mocksOpts.mocks.$router.push).not.toHaveBeenCalled();
  });
});
