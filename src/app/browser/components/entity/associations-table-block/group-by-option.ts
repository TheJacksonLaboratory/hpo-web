import { GroupSummaryEntry } from '../../../pages/entity/association-grouping';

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
