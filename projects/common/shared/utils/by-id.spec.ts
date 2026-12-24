import { replaceById, withoutId } from './by-id';

describe('by id', () => {
  const items = [
    { id: 'a', name: 'first' },
    { id: 'b', name: 'second' },
  ];

  it('replaces the item with the same id and keeps the order', () => {
    expect(replaceById(items, { id: 'b', name: 'changed' })).toEqual([
      { id: 'a', name: 'first' },
      { id: 'b', name: 'changed' },
    ]);
  });

  it('drops the item with the id', () => {
    expect(withoutId(items, 'a')).toEqual([{ id: 'b', name: 'second' }]);
  });
});
