import type { FieldSpec } from './card-catalog';
import { emptyPair, numberOf, pairsOf, withPair } from './field-value';

const MAPPINGS: FieldSpec = {
  name: 'mappings',
  label: 'Fields',
  type: 'pairs',
  required: false,
  default: null,
  choices: [],
  minimum: null,
  maximum: null,
  pair: ['to', 'from'],
  help: '',
  shownWhen: null,
};

describe('field values', () => {
  it('reads pairs by the names the field gives, dropping what is not an object', () => {
    expect(pairsOf([{ to: 'total', from: 'body.count' }, 'junk', { to: 3 }], MAPPINGS)).toEqual([
      { to: 'total', from: 'body.count' },
      { to: '3', from: '' },
    ]);
  });

  it('edits one side of one pair', () => {
    const pairs = [emptyPair(MAPPINGS), emptyPair(MAPPINGS)];

    expect(withPair(pairs, 1, 'to', 'total')).toEqual([
      { to: '', from: '' },
      { to: 'total', from: '' },
    ]);
  });

  it('turns an empty or broken number into nothing', () => {
    expect([numberOf(''), numberOf('abc'), numberOf('12.5')]).toEqual([null, null, 12.5]);
  });
});
