/**
 * Default manual mock for `@/api/AuthAxios`.
 *
 * In API/unit tests that stub HTTP:
 *   jest.mock('@/api/AuthAxios');
 *
 * Rare cases (custom default implementations) can still pass a factory to jest.mock.
 */
import { jest } from '@jest/globals';

const mockAuthAxios = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  patch: jest.fn(),
  delete: jest.fn(),
};

export default mockAuthAxios;
