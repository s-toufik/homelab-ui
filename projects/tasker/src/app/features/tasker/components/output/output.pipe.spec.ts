import { OutputPipe } from './output.pipe';

describe('OutputPipe', () => {
  const pipe = new OutputPipe();

  it('shows text as it is and anything else as indented JSON', () => {
    expect(pipe.transform('done')).toBe('done');
    expect(pipe.transform({ status: 200 })).toBe('{\n  "status": 200\n}');
  });

  it('shows nothing for a missing output', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
