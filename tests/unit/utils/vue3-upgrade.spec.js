import { deleteReactive } from '@/utils/vue3-upgrade';

describe('deleteReactive', () => {
  it('removes an element from an array at the given index', () => {
    const items = ['a', 'b', 'c'];

    deleteReactive(items, 1);

    expect(items).toEqual(['a', 'c']);
  });

  it('removes a property from a plain object', () => {
    const obj = { keep: 1, remove: 2 };

    deleteReactive(obj, 'remove');

    expect(obj).toEqual({ keep: 1 });
    expect(Object.prototype.hasOwnProperty.call(obj, 'remove')).toBe(false);
  });

  it('removes the first element when index is 0', () => {
    const items = [1, 2, 3];

    deleteReactive(items, 0);

    expect(items).toEqual([2, 3]);
  });
});
