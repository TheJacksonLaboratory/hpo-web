import { Component, ContentChild, Input, OnChanges, TemplateRef, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Table, TableModule } from 'primeng/table';
import { PrimeTemplate } from 'primeng/api';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import { Tooltip } from 'primeng/tooltip';
import { AssociationsBarChartComponent } from '../associations-bar-chart/associations-bar-chart.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { GroupSummaryEntry } from '../../../pages/entity/association-grouping';
import { GroupByOption } from './group-by-option';

/** Row count above which every associations table paginates. */
export const PAGINATION_THRESHOLD = 100;

/** Page sizes for ungrouped tables that paginate at any length. The first is the default. */
const PAGE_SIZES = [10, 20, 50];

/** Page sizes for tables that paginate only above {@link PAGINATION_THRESHOLD}. The first is the default. */
const LARGE_PAGE_SIZES = [50, 100, 200];

/** One entry in an associations table's "Sort by" dropdown. */
export interface SortOption {
  /** Text shown in the dropdown, e.g. `Disease Name (A-Z)`. */
  label: string;
  /** Row property to sort on. */
  field: string;
  /** Sort direction: `1` ascending, `-1` descending. */
  order: 1 | -1;
}

/**
 * One anchored association section: a heading carrying the row count, optional
 * sort and filter controls, and a paginated table.
 *
 * Replaces the per-column `applyXFilter` methods and hand-wired
 * sort/paginator/filter setup that each of the three legacy entity pages
 * repeated - see `docs/adr/0001-HPO-68-unified-entity-page.md`.
 *
 * Columns are content-projected rather than configured, so each page declares
 * its own cells and keeps full control of their markup. Callers must provide
 * both templates whenever the section can actually render rows; a section that
 * is always empty (no backing field yet) may omit them, since only the heading
 * and empty state render:
 *
 * - `#headerCells` - the `<th>` elements for one header row.
 * - `#rowCells` - the `<td>` elements for one body row. The row is passed as
 *   the implicit context, so `let-row` binds it.
 *
 * The surrounding `<tr>` is supplied by this component; projecting one would
 * nest it.
 *
 * Projected cells must not use PrimeNG directives that inject `Table`
 * (`pSortableColumn`, `p-sortIcon`): the template is declared in the caller,
 * where `Table` is not an ancestor, so they throw `NG0201` and the header row
 * silently renders empty. Sorting is offered through {@link sortOptions}.
 *
 * @example
 * ```html
 * <app-associations-table-block
 *   anchorId="gene-associations"
 *   title="Gene Associations"
 *   [value]="viewModel.geneAssoc"
 *   [networkError]="viewModel.networkError"
 *   [globalFilterFields]="['id', 'name']"
 *   [sortOptions]="geneSortOptions"
 *   [emptyCtaLink]="contributeLinks.gene"
 * >
 *   <ng-template #headerCells>
 *     <th>Gene Id</th>
 *   </ng-template>
 *   <ng-template #rowCells let-row>
 *     <td>{{ row.id }}</td>
 *   </ng-template>
 * </app-associations-table-block>
 * ```
 */
@Component({
  selector: 'app-associations-table-block',
  standalone: true,
  imports: [NgTemplateOutlet, FormsModule, TableModule, PrimeTemplate, IconField, InputIcon, InputText, Select, Skeleton, Tooltip, EmptyStateComponent, AssociationsBarChartComponent],
  templateUrl: './associations-table-block.component.html',
})
export class AssociationsTableBlockComponent implements OnChanges {
  /**
   * DOM id for this section, used as the scroll target by the "On this page"
   * panel menu. Must match the `anchor` of the corresponding
   * {@link PanelMenuItem}.
   */
  @Input() anchorId: string;

  /** Section heading, e.g. `Disease Associations`. */
  @Input() title: string;

  /**
   * Optional explanatory sentence shown under the heading, for anything the
   * label alone cannot carry - how a set is derived, what it excludes, where
   * it comes from. Keeps qualifiers out of the label, which also has to read
   * well in the "On this page" panel.
   */
  @Input() description?: string;

  /** Rows to render. An empty array shows the empty state instead of the table. */
  @Input() value: unknown[] = [];

  /** Shows a skeleton in place of the table while the rows are being fetched. */
  @Input() loading = false;

  /**
   * Replaces the table with an annotation-network error block. Set when the
   * entity resolved but its annotations did not, so the rest of the page can
   * still render.
   */
  @Input() networkError = false;

  /** Whether to offer the free-text filter box. */
  @Input() filterable = true;

  /**
   * Whether to paginate at any length while ungrouped. Off shows every row at once,
   * up to {@link PAGINATION_THRESHOLD} rows.
   */
  @Input() paginated = true;

  /**
   * Row properties the filter box searches, along with the grouped property while a
   * grouping is active. Required for filtering to do anything.
   */
  @Input() globalFilterFields: string[] = [];

  /**
   * Where the empty state's "contribute" call to action points. Required for
   * the empty state to render a link at all, since each association type is
   * curated through a different channel.
   */
  @Input() emptyCtaLink?: string;

  /** Options for the "Sort by" dropdown (Figma: Left Inputs / select). Omit to hide it. */
  @Input() sortOptions?: SortOption[];

  /**
   * Row property to group by, which inserts a subheader row wherever its value
   * changes. Requires {@link groupHeaderCellsTpl}. A group is a run of adjacent
   * rows, not a bucket, so the table orders rows by this property first.
   */
  @Input() groupRowsBy?: string;

  /**
   * Explicit order for {@link groupRowsBy}'s values, applied while no sort
   * option is chosen. Values outside the list sort last. Without it the table
   * orders groups alphabetically.
   */
  @Input() groupOrder?: string[];

  /**
   * Choices for the "Group by" dropdown. The first option is selected by
   * default. While set, the selected option supplies the rows and grouping, and
   * {@link value}, {@link groupRowsBy} and {@link groupOrder} no longer apply to
   * the table.
   */
  @Input() groupByOptions?: GroupByOption[];

  /**
   * Whether to offer the Table/Chart toggle. The toggle shows only when at least
   * one group-by option has a non-empty `summary`, and its chart button is
   * disabled while the selected option has none.
   */
  @Input() chartable = false;

  /** Number shown in the heading. Defaults to the length of {@link value}. */
  @Input() count?: number;

  /** File name stem for the chart's PNG and CSV downloads. */
  @Input() exportName?: string;

  /** Projected `<th>` cells for the header row. See the class example. */
  @ContentChild('headerCells', { read: TemplateRef }) headerCellsTpl: TemplateRef<unknown>;

  /** Projected `<td>` cells for a body row, with the row as implicit context. */
  @ContentChild('rowCells', { read: TemplateRef }) rowCellsTpl: TemplateRef<unknown>;

  /**
   * Projected `<td>` for a group subheader, with the first row of the group as
   * the implicit context. Must carry its own `colspan`.
   */
  @ContentChild('groupHeaderCells', { read: TemplateRef }) groupHeaderCellsTpl: TemplateRef<unknown>;

  /** The underlying PrimeNG table, used to drive global filtering. */
  @ViewChild('dt') table: Table;

  /** Entry that clears the sort, listed first in the "Sort by" dropdown. Its `field` is empty. */
  readonly defaultSort: SortOption = { label: 'Default', field: '', order: 1 };

  /** Entries of the "Sort by" dropdown: {@link defaultSort} followed by {@link sortOptions}. */
  sortChoices: SortOption[] = [this.defaultSort];

  /**
   * Copy of {@link activeRows} bound to the table, which sorts it in place. A fresh
   * copy restores the order of the source rows. Holds one group's rows while
   * {@link selectedGroup} is set.
   */
  tableRows: unknown[] = [];

  /** Index of the first row on the current page. */
  first = 0;

  /** Page sizes offered by the paginator. */
  pageSizes: number[] = PAGE_SIZES;

  /** Rows per page, one of {@link pageSizes}. */
  pageSize = PAGE_SIZES[0];

  /** Row properties the table's global filter searches. */
  filterFields: string[] = [];

  /** Current text of the filter box. */
  filterText = '';

  /** Group chosen in the chart, whose rows alone show in the table; undefined shows every group. */
  selectedGroup?: string;

  /** Currently chosen sort option; {@link defaultSort} while the table is unsorted. */
  selectedSort: SortOption = this.defaultSort;

  /** Row property the table is sorted on, mirrored from {@link selectedSort}. */
  sortField?: string;

  /** Sort direction the table is sorted in, mirrored from {@link selectedSort}. */
  sortOrder: 1 | -1 = 1;

  /** Currently chosen group-by option, or undefined without {@link groupByOptions}. */
  selectedGroupBy?: GroupByOption;

  /** Whether the rows show as a table or as the chart. */
  view: 'table' | 'chart' = 'table';

  /** Buttons of the Table/Chart toggle. */
  readonly viewOptions: { view: 'table' | 'chart'; label: string; icon: string }[] = [
    { view: 'table', label: 'Table view', icon: 'pi pi-table' },
    { view: 'chart', label: 'Chart view', icon: 'pi pi-chart-bar' },
  ];

  /** Hint on the chart button while it is disabled. */
  readonly chartDisabledHint = 'Choose a Group by option to see the chart';

  /**
   * Keeps {@link selectedGroupBy} pointing at a current option: the option with
   * the same label when one exists, otherwise the first option. Rebuilds
   * {@link sortChoices} and {@link tableRows}. Clears {@link selectedGroup} when that
   * group no longer exists. Returns to the table view when the chart has no data to show.
   */
  ngOnChanges(): void {
    this.sortChoices = [this.defaultSort, ...(this.sortOptions ?? [])];
    this.selectedGroupBy = this.groupByOptions?.length
      ? (this.groupByOptions.find((option) => option.label === this.selectedGroupBy?.label) ?? this.groupByOptions[0])
      : undefined;
    if (!this.activeSummary?.some((entry) => entry.label === this.selectedGroup)) {
      this.clearSelectedGroup();
    }
    this.refreshRows();
    if (!this.activeSummary) {
      this.view = 'table';
    }
  }

  /** Rows the table shows: the selected option's rows, else {@link value}. */
  get activeRows(): unknown[] {
    return this.selectedGroupBy?.rows ?? this.value;
  }

  /**
   * Whether the "Sort by" dropdown shows: in the table view, without group-by
   * options or while the first option is selected.
   */
  get showSortOptions(): boolean {
    return this.view === 'table' && (!this.groupByOptions?.length || this.selectedGroupBy === this.groupByOptions[0]);
  }

  /** Row property the table groups on, from the selected option, else {@link groupRowsBy}. */
  get activeGroupField(): string | undefined {
    return this.selectedGroupBy ? this.selectedGroupBy.groupField : this.groupRowsBy;
  }

  /** Whether the table paginates at any length: when {@link paginated} and ungrouped. */
  private get alwaysPaginates(): boolean {
    return this.paginated && !this.activeGroupField;
  }

  /**
   * Whether the paginator shows. Above {@link PAGINATION_THRESHOLD} rows it always does.
   * Counts {@link tableRows}, so text typed in the filter box does not change it.
   */
  get showPaginator(): boolean {
    return this.alwaysPaginates || this.tableRows.length > PAGINATION_THRESHOLD;
  }

  /** Explicit group order, from the selected option, else {@link groupOrder}. */
  get activeGroupOrder(): string[] | undefined {
    return this.selectedGroupBy ? this.selectedGroupBy.groupOrder : this.groupOrder;
  }

  /** The selected option's chart data, or undefined when it has none or it is empty. */
  get activeSummary(): GroupSummaryEntry[] | undefined {
    return this.selectedGroupBy?.summary?.length ? this.selectedGroupBy.summary : undefined;
  }

  /** Whether the Table/Chart toggle shows: when {@link chartable} and any option has chart data. */
  get showViewToggle(): boolean {
    return this.chartable && !!this.groupByOptions?.some((option) => option.summary?.length);
  }

  /**
   * Whether a view cannot be chosen for the selected option.
   *
   * @param view The view to check.
   * @returns True for the chart while there is no {@link activeSummary}.
   */
  isViewDisabled(view: 'table' | 'chart'): boolean {
    return view === 'chart' && !this.activeSummary;
  }

  /**
   * Color classes for one button of the Table/Chart toggle.
   *
   * @param view The view the button selects.
   * @returns Classes for the button's selected, disabled or default state.
   */
  viewButtonClass(view: 'table' | 'chart'): string {
    if (this.view === view) {
      return 'bg-primary text-primary-contrast focus-visible:!outline-primary-contrast';
    }
    return this.isViewDisabled(view) ? 'text-fg-muted opacity-50 cursor-not-allowed' : 'text-fg hover:bg-content-hover';
  }

  /**
   * Shows the given view, unless it is disabled.
   *
   * @param view The view chosen in the toggle.
   */
  onViewSelect(view: 'table' | 'chart'): void {
    if (!this.isViewDisabled(view)) {
      this.view = view;
    }
  }

  /**
   * Applies the filter box's text as a "contains" match across
   * {@link filterFields}. Clears {@link selectedGroup}, so the text searches every group.
   *
   * @param value Current contents of the filter input.
   */
  onFilterInput(value: string): void {
    this.filterText = value;
    if (this.selectedGroup !== undefined) {
      this.selectedGroup = undefined;
      this.refreshRows();
    }
    this.table?.filterGlobal(value, 'contains');
  }

  /**
   * Pushes the chosen {@link selectedSort} into the table's sort bindings and hands
   * the table a fresh copy of the source rows. Choosing {@link defaultSort} clears
   * the sort and so restores the source row order.
   */
  onSortChange(): void {
    this.sortField = this.selectedSort?.field || undefined;
    this.sortOrder = this.selectedSort?.order ?? 1;
    this.refreshRows();
  }

  /**
   * Clears the sort and {@link selectedGroup}, and reloads {@link tableRows}, after the
   * group-by option changes. Keeps the current view, and returns to the table view only when the
   * new option has no chart data.
   */
  onGroupByChange(): void {
    this.clearSelectedGroup();
    this.selectedSort = this.defaultSort;
    this.sortField = undefined;
    this.sortOrder = 1;
    this.refreshRows();
    if (!this.activeSummary) {
      this.view = 'table';
    }
  }

  /**
   * Counts the rows in the group with the given label among the rows the table
   * currently shows, so the count follows the filter box.
   *
   * @param label Value of the grouped property.
   * @returns Number of shown rows in that group.
   */
  groupCount(label: string): number {
    const rows = (this.table?.filteredValue ?? this.activeRows) as Record<string, unknown>[];
    return rows.filter((row) => row[this.activeGroupField] === label).length;
  }

  /**
   * Switches to the table view, puts the given group's name in the filter box and
   * shows only that group's rows. Replaces any text typed in the box.
   *
   * @param label Value of the grouped property, as emitted by the chart.
   */
  onBarSelect(label: string): void {
    this.view = 'table';
    this.filterText = label;
    this.selectedGroup = label;
    if (this.table) {
      delete this.table.filters['global'];
      this.table.filteredValue = null;
    }
    this.refreshRows();
  }

  /**
   * Reloads {@link tableRows} from {@link activeRows}, narrowed to
   * {@link selectedGroup} when one is set, and updates {@link filterFields}. Returns to
   * the first page, and to the default page size when {@link pageSizes} changes.
   */
  private refreshRows(): void {
    const field = this.activeGroupField;
    this.filterFields = field ? [...new Set([...this.globalFilterFields, field])] : this.globalFilterFields;
    this.tableRows = this.activeRows.filter(
      (row) => this.selectedGroup === undefined || (row as Record<string, unknown>)[field] === this.selectedGroup,
    );
    this.first = 0;
    const pageSizes = this.alwaysPaginates ? PAGE_SIZES : LARGE_PAGE_SIZES;
    if (this.pageSizes !== pageSizes) {
      this.pageSizes = pageSizes;
      this.pageSize = pageSizes[0];
    }
  }

  /** Clears {@link selectedGroup} and its name from the filter box. Typed text stays. */
  private clearSelectedGroup(): void {
    if (this.selectedGroup !== undefined) {
      this.selectedGroup = undefined;
      this.filterText = '';
    }
  }

  /** Whether the table hands sorting back to {@link sortRows}. */
  get usesGroupOrder(): boolean {
    return !!this.activeGroupOrder?.length;
  }

  /**
   * Sorts rows by {@link activeGroupOrder} while no sort option is chosen, and by the
   * chosen field otherwise.
   *
   * While the sort field differs from the grouped field, the table sends a
   * `multiSortMeta` list in place of `field` and `order`. Rows are then ordered by
   * the entry for the chosen sort field alone, and left unchanged when the list has none.
   *
   * @param event The table's sort request, carrying the rows to order in place.
   */
  sortRows(event: {
    data?: unknown[];
    field?: string;
    order?: number;
    multiSortMeta?: { field: string; order: number }[];
  }): void {
    const { field, order } = event.multiSortMeta?.find((meta) => meta.field === this.sortField) ?? event;
    if (!field) {
      return;
    }

    const byGroupOrder = this.usesGroupOrder && !this.sortField;
    const key = (row: unknown) => {
      const value = (row as Record<string, unknown>)?.[field];
      if (!byGroupOrder) {
        return value as string | number;
      }
      const index = this.activeGroupOrder.indexOf(value as string);
      return index === -1 ? this.activeGroupOrder.length : index;
    };

    event.data?.sort((a, b) => {
      const [first, second] = [key(a), key(b)];
      const result = first < second ? -1 : first > second ? 1 : 0;
      return result * order;
    });
  }
}
