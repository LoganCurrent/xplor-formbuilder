import {
  reloadOnceForChunkError,
  clearChunkReloadFlag,
  CHUNK_RELOAD_FLAG,
} from '../../../src/utils/chunkReload';

function createMemoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: jest.fn((key) => (key in data ? data[key] : null)),
    setItem: jest.fn((key, value) => {
      data[key] = String(value);
    }),
    removeItem: jest.fn((key) => {
      delete data[key];
    }),
    _data: data,
  };
}

describe('reloadOnceForChunkError', () => {
  it('reloads once and records a guard flag', () => {
    const storage = createMemoryStorage();
    const reload = jest.fn();

    const handled = reloadOnceForChunkError({ storage, reload });

    expect(handled).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(storage.getItem(CHUNK_RELOAD_FLAG)).toBe('true');
  });

  it('does not reload twice in a row (guards against reload loops)', () => {
    const storage = createMemoryStorage({ [CHUNK_RELOAD_FLAG]: 'true' });
    const reload = jest.fn();

    const handled = reloadOnceForChunkError({ storage, reload });

    expect(handled).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload when storage is unavailable (avoids reload loops)', () => {
    const throwingStorage = {
      getItem: jest.fn(() => {
        throw new Error('storage disabled');
      }),
      setItem: jest.fn(() => {
        throw new Error('storage disabled');
      }),
      removeItem: jest.fn(),
    };
    const reload = jest.fn();

    const handled = reloadOnceForChunkError({
      storage: throwingStorage,
      reload,
    });

    // Without a persistable guard we cannot detect a repeat reload, so we must
    // not reload to avoid an infinite loop when the failure persists.
    expect(handled).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('clearChunkReloadFlag', () => {
  it('removes the guard flag so a future deploy can recover again', () => {
    const storage = createMemoryStorage({ [CHUNK_RELOAD_FLAG]: 'true' });

    clearChunkReloadFlag({ storage });

    expect(storage.removeItem).toHaveBeenCalledWith(CHUNK_RELOAD_FLAG);
    expect(storage.getItem(CHUNK_RELOAD_FLAG)).toBeNull();
  });

  it('swallows storage errors', () => {
    const throwingStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(() => {
        throw new Error('storage disabled');
      }),
    };

    expect(() =>
      clearChunkReloadFlag({ storage: throwingStorage })
    ).not.toThrow();
  });
});
