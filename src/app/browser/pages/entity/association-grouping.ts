/** Label of the group holding rows that carry no label. Always sorted last. */
export const NOT_SPECIFIED = 'Not specified';

/** Display names for the evidence codes used by disease associations. */
export const EVIDENCE_LABELS: Record<string, string> = {
  PCS: 'Published clinical study',
  TAS: 'Traceable author statement',
  IEA: 'Inferred from electronic annotation',
};

/** One bar or one group: its label and how many rows it holds. */
export interface GroupSummaryEntry {
  label: string;
  count: number;
}

/** A row copied into one group. `group` is the label it is filed under. */
export type GroupedRow<Row> = Row & { group: string };

/** Rows filed under their labels, with a per-label summary. */
export interface LabelledGrouping<Row> {
  /** One entry per row and distinct label, ordered by summary order and stable within a group. */
  rows: GroupedRow<Row>[];
  /** One entry per label, by count descending then label ascending, with {@link NOT_SPECIFIED} last. */
  summary: GroupSummaryEntry[];
  /** Number of source rows with more than one distinct label. */
  multiLabelCount: number;
}

/**
 * Files each row under every distinct label it carries.
 *
 * A row with no labels is filed under {@link NOT_SPECIFIED}. A row with several
 * distinct labels is copied once into each of their groups.
 *
 * @param rows - The source rows.
 * @param labelsOf - Returns the labels of one row. Duplicates are ignored.
 * @returns The grouped rows, the per-label summary, and the count of multi-label source rows.
 */
export function groupByLabels<Row>(rows: Row[], labelsOf: (row: Row) => string[]): LabelledGrouping<Row> {
  const groups = new Map<string, GroupedRow<Row>[]>();
  let multiLabelCount = 0;

  for (const row of rows) {
    const labels = [...new Set(labelsOf(row))];
    if (labels.length > 1) {
      multiLabelCount++;
    }
    for (const label of labels.length ? labels : [NOT_SPECIFIED]) {
      const members = groups.get(label) ?? [];
      members.push({ ...row, group: label });
      groups.set(label, members);
    }
  }

  const rank = (label: string): number => (label === NOT_SPECIFIED ? 1 : 0);
  const summary = [...groups]
    .map(([label, members]) => ({ label, count: members.length }))
    .sort((a, b) =>
      rank(a.label) - rank(b.label) || b.count - a.count || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));

  return {
    rows: summary.flatMap(({ label }) => groups.get(label) ?? []),
    summary,
    multiLabelCount,
  };
}

/**
 * Returns the display name of an evidence code.
 *
 * @param code - An evidence code such as `PCS`.
 * @returns The name from {@link EVIDENCE_LABELS}, or `code` itself when it has none.
 */
export function evidenceLabel(code: string): string {
  return EVIDENCE_LABELS[code] ?? code;
}

/**
 * Builds the note shown when some rows appear in more than one group.
 *
 * @param n - Number of rows that carry more than one label.
 * @param noun - Singular and plural name of the rows, e.g. `{ one: 'disease', many: 'diseases' }`.
 * @param subject - What the rows have several of, e.g. `mode of inheritance`.
 * @returns The note, or `undefined` when `n` is 0.
 */
export function multiLabelNote(n: number, noun: { one: string; many: string }, subject: string): string | undefined {
  if (n === 0) {
    return undefined;
  }
  return n === 1
    ? `1 ${noun.one} has more than one ${subject}, so it appears in more than one group.`
    : `${n} ${noun.many} have more than one ${subject}, so they appear in more than one group.`;
}

/**
 * Turns text into a lowercase, hyphen-separated file name stem.
 *
 * @param text - Any text, e.g. a term name.
 * @returns The letters and digits of `text`, lowercased, with runs of anything else replaced by one hyphen.
 */
export function fileNameSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
