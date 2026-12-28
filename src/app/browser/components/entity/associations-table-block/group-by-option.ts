import { GroupSummaryEntry, groupByLabels, multiLabelNote } from '../../../pages/entity/association-grouping';

/** One choice in an associations table's group-by dropdown. */
export interface GroupByOption {
  /** Dropdown text, e.g. `None`, `Body system`, `Inheritance`, `Evidence`. */
  label: string;
  /** Rows the table shows under this option. */
  rows: unknown[];
  /** Row property to group on; absent means the rows are shown ungrouped. */
  groupField?: string;
  /** Explicit group order; absent means the table's default alphabetical order. */
  groupOrder?: string[];
  /** Chart data; absent means this option has no chart toggle. */
  summary?: GroupSummaryEntry[];
  /** Text shown under the toolbar while this option is active. */
  note?: string;
}

/**
 * Builds a group-by option that files each row under the labels it carries.
 *
 * @param label - Dropdown text of the option.
 * @param rows - The source rows.
 * @param labelsOf - Returns the labels of one row.
 * @param noun - Singular and plural name of the rows, used in the multi-label note.
 * @param subject - What a row can have several of, used in the multi-label note.
 * @returns An option grouping on `group`, ordered and charted by the label summary.
 */
export function labelledGroupByOption<Row>(
  label: string,
  rows: Row[],
  labelsOf: (row: Row) => string[],
  noun: { one: string; many: string },
  subject: string
): GroupByOption {
  const grouping = groupByLabels(rows, labelsOf);
  return {
    label,
    rows: grouping.rows,
    groupField: 'group',
    groupOrder: grouping.summary.map((entry) => entry.label),
    summary: grouping.summary,
    note: multiLabelNote(grouping.multiLabelCount, noun, subject),
  };
}
