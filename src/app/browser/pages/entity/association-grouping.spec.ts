import { evidenceLabel, fileNameSlug, groupByLabels, multiLabelNote, NOT_SPECIFIED } from './association-grouping';

interface Disease {
  id: string;
  modes: string[];
}

const diseases = (modes: Record<string, string[]>): Disease[] =>
  Object.entries(modes).map(([id, m]) => ({ id, modes: m }));

const modesOf = (d: Disease): string[] => d.modes;

describe('groupByLabels', () => {
  const fixture = diseases({ A: ['AD'], B: ['AD', 'AR'], C: [], D: ['AR'], E: ['AD'] });
  const grouping = groupByLabels(fixture, modesOf);

  it('copies a row into each group it belongs to', () => {
    expect(grouping.rows).toHaveLength(6);
    const b = grouping.rows.filter((r) => r.id === 'B');
    expect(b.map((r) => r.group)).toEqual(['AD', 'AR']);
  });

  it('orders rows by summary order, stable within a group', () => {
    expect(grouping.rows.map((r) => `${r.group}:${r.id}`)).toEqual([
      'AD:A', 'AD:B', 'AD:E', 'AR:B', 'AR:D', `${NOT_SPECIFIED}:C`,
    ]);
  });

  it('summarises by count descending with Not specified last', () => {
    expect(grouping.summary).toEqual([
      { label: 'AD', count: 3 },
      { label: 'AR', count: 2 },
      { label: 'Not specified', count: 1 },
    ]);
  });

  it('counts source rows with more than one label', () => {
    expect(grouping.multiLabelCount).toBe(1);
  });

  it('counts a label repeated on one row once', () => {
    const g = groupByLabels(diseases({ A: ['AD', 'AD'] }), modesOf);
    expect(g.rows).toHaveLength(1);
    expect(g.summary).toEqual([{ label: 'AD', count: 1 }]);
    expect(g.multiLabelCount).toBe(0);
  });

  it('sorts equal counts by label ascending', () => {
    const g = groupByLabels(diseases({ A: ['XL'], B: ['AR'], C: ['AD'] }), modesOf);
    expect(g.summary.map((s) => s.label)).toEqual(['AD', 'AR', 'XL']);
  });

  it('keeps Not specified last when it is the largest group', () => {
    const rows = [
      ...Array.from({ length: 201 }, (_, i) => ({ id: `a${i}`, modes: ['AD'] })),
      ...Array.from({ length: 212 }, (_, i) => ({ id: `n${i}`, modes: [] as string[] })),
    ];
    const g = groupByLabels(rows, modesOf);
    expect(g.summary).toEqual([
      { label: 'AD', count: 201 },
      { label: NOT_SPECIFIED, count: 212 },
    ]);
    expect(g.rows[g.rows.length - 1].group).toBe(NOT_SPECIFIED);
  });

  it('returns an empty grouping for no rows', () => {
    expect(groupByLabels([], modesOf)).toEqual({ rows: [], summary: [], multiLabelCount: 0 });
  });
});

describe('evidenceLabel', () => {
  it('expands known codes', () => {
    expect(evidenceLabel('PCS')).toBe('Published clinical study');
    expect(evidenceLabel('TAS')).toBe('Traceable author statement');
    expect(evidenceLabel('IEA')).toBe('Inferred from electronic annotation');
  });

  it('returns unknown codes as-is', () => {
    expect(evidenceLabel('XYZ')).toBe('XYZ');
  });
});

describe('multiLabelNote', () => {
  const noun = { one: 'disease', many: 'diseases' };

  it('returns undefined for zero', () => {
    expect(multiLabelNote(0, noun, 'mode of inheritance')).toBeUndefined();
  });

  it('returns the plural copy', () => {
    expect(multiLabelNote(10, noun, 'mode of inheritance')).toBe(
      '10 diseases have more than one mode of inheritance, so they appear in more than one group.',
    );
  });

  it('returns the singular copy', () => {
    expect(multiLabelNote(1, noun, 'mode of inheritance')).toBe(
      '1 disease has more than one mode of inheritance, so it appears in more than one group.',
    );
  });

  it('works for other subjects', () => {
    expect(multiLabelNote(2, noun, 'type of evidence')).toBe(
      '2 diseases have more than one type of evidence, so they appear in more than one group.',
    );
  });
});

describe('fileNameSlug', () => {
  it('lowercases and hyphenates, trimming the ends', () => {
    expect(fileNameSlug('Abnormal heart (rhythm)!')).toBe('abnormal-heart-rhythm');
    expect(fileNameSlug('OMIM:182410')).toBe('omim-182410');
  });
});
