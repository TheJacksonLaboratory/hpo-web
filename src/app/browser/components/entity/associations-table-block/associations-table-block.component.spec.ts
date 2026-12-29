import { Component, EventEmitter } from '@angular/core';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Tooltip } from 'primeng/tooltip';
import { AssociationsTableBlockComponent, PAGINATION_THRESHOLD, SortOption } from './associations-table-block.component';
import { GroupByOption } from './group-by-option';

jest.mock('../associations-bar-chart/associations-bar-chart.component', () => {
  const { Component, EventEmitter, Input, Output } = jest.requireActual('@angular/core');
  class AssociationsBarChartComponent {
    data: unknown;
    exportName: unknown;
    barSelect = new EventEmitter();
  }
  Component({ selector: 'app-associations-bar-chart', standalone: true, template: '<canvas></canvas>' })(
    AssociationsBarChartComponent,
  );
  Input()(AssociationsBarChartComponent.prototype, 'data');
  Input()(AssociationsBarChartComponent.prototype, 'exportName');
  Output()(AssociationsBarChartComponent.prototype, 'barSelect');
  return { AssociationsBarChartComponent };
});

@Component({
  standalone: true,
  imports: [AssociationsTableBlockComponent],
  template: `
    <app-associations-table-block
      anchorId="disease-associations"
      title="Disease Associations"
      [value]="value"
      [loading]="loading"
      [networkError]="networkError"
      [emptyCtaLink]="emptyCtaLink"
      [description]="description"
      [paginated]="paginated"
    >
      <ng-template #headerCells>
        <th>Id</th>
        <th>Name</th>
      </ng-template>
      <ng-template #rowCells let-row>
        <td>{{ row.id }}</td>
        <td>{{ row.name }}</td>
      </ng-template>
    </app-associations-table-block>
  `,
})
class HostComponent {
  value: { id: string; name: string }[] = [];
  loading = false;
  networkError = false;
  emptyCtaLink?: string;
  description?: string;
  paginated = true;
}

describe('AssociationsTableBlockComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
  });

  it('omits the description subheader when none is given', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').nextElementSibling).toBeNull();
  });

  it('renders the description as a subheader directly under the heading', () => {
    fixture.componentInstance.description = 'Diseases curated with this phenotype.';
    fixture.detectChanges();

    const subheader = fixture.nativeElement.querySelector('h2').nextElementSibling;
    expect(subheader.tagName).toBe('P');
    expect(subheader.textContent.trim()).toBe('Diseases curated with this phenotype.');
  });

  it('keeps the description visible when the section is empty', () => {
    fixture.componentInstance.value = [];
    fixture.componentInstance.description = 'Diseases curated with this phenotype.';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-empty-state')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Diseases curated with this phenotype.');
  });

  it('shows a loading skeleton and no table while loading', () => {
    fixture.componentInstance.loading = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('p-skeleton')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('p-table')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('app-empty-state')).toBeFalsy();
  });

  it('shows a network error message instead of the table', () => {
    fixture.componentInstance.networkError = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ontology Annotation Network Error');
    expect(fixture.nativeElement.querySelector('p-table')).toBeFalsy();
  });

  it('delegates to the empty state when there are no rows', () => {
    fixture.componentInstance.value = [];
    fixture.componentInstance.emptyCtaLink = 'https://example.com';
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('app-empty-state');
    expect(emptyState).toBeTruthy();
    expect(emptyState.querySelector('a').getAttribute('href')).toBe('https://example.com');
  });

  it('renders projected header/row templates when rows are present', () => {
    fixture.componentInstance.value = [
      { id: 'OMIM:100100', name: 'Test disease one' },
      { id: 'OMIM:100200', name: 'Test disease two' },
    ];
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('OMIM:100100');
    expect(text).toContain('Test disease two');
  });

  it('reports the row count in the heading, in every state', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Disease Associations (0)');

    fixture.componentInstance.value = [
      { id: 'OMIM:100100', name: 'Test disease one' },
      { id: 'OMIM:100200', name: 'Test disease two' },
    ];
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Disease Associations (2)');
  });

  describe('pagination', () => {
    const manyRows = Array.from({ length: 25 }, (_, i) => ({ id: `OMIM:${100100 + i}`, name: `Test disease ${i}` }));

    it('paginates by default, showing one page of rows', () => {
      fixture.componentInstance.value = manyRows;
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('p-paginator')).not.toBeNull();
      expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(10);
    });

    it('renders every row and no paginator when pagination is off', () => {
      fixture.componentInstance.value = manyRows;
      fixture.componentInstance.paginated = false;
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('p-paginator')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(25);
    });

    it.each([
      { length: PAGINATION_THRESHOLD, paginates: false, shown: PAGINATION_THRESHOLD },
      { length: PAGINATION_THRESHOLD + 1, paginates: true, shown: 50 },
    ])('shows $shown of $length rows when pagination is off', ({ length, paginates, shown }) => {
      fixture.componentInstance.value = Array.from({ length }, (_, i) => ({ id: `OMIM:${i}`, name: `Disease ${i}` }));
      fixture.componentInstance.paginated = false;
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('p-paginator') !== null).toBe(paginates);
      expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(shown);
    });
  });
});

@Component({
  standalone: true,
  imports: [AssociationsTableBlockComponent],
  template: `
    <app-associations-table-block
      anchorId="phenotype-associations"
      title="Phenotype Associations"
      [value]="value"
      [groupRowsBy]="groupRowsBy"
      [groupOrder]="groupOrder"
      [paginated]="false"
    >
      <ng-template #headerCells>
        <th>Id</th>
        <th>Name</th>
      </ng-template>
      <ng-template #groupHeaderCells let-row>
        <td colspan="2">{{ row.category }} ({{ row.categoryCount }})</td>
      </ng-template>
      <ng-template #rowCells let-row>
        <td>{{ row.id }}</td>
        <td>{{ row.name }}</td>
      </ng-template>
    </app-associations-table-block>
  `,
})
class GroupedHostComponent {
  value: { id: string; name: string; category: string; categoryCount: number }[] = [
    { id: 'HP:0004322', name: 'Short stature', category: 'Growth', categoryCount: 2 },
    { id: 'HP:0001510', name: 'Growth delay', category: 'Growth', categoryCount: 2 },
    { id: 'HP:0000252', name: 'Microcephaly', category: 'Head and neck', categoryCount: 1 },
  ];
  groupRowsBy?: string = 'category';
  groupOrder?: string[];
}

describe('AssociationsTableBlockComponent grouping', () => {
  let fixture: ComponentFixture<GroupedHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GroupedHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(GroupedHostComponent);
  });

  it('inserts one subheader per run of rows sharing the grouped value', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Growth (2)');
    expect(text).toContain('Head and neck (1)');
  });

  it('renders every row alongside the subheaders', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    for (const name of ['Short stature', 'Growth delay', 'Microcephaly']) {
      expect(text).toContain(name);
    }
  });

  const subheaderText = () =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tbody td[colspan]')).map((cell) =>
      (cell.textContent ?? '').trim(),
    );

  it('gathers scattered rows of one value into a single group', () => {
    fixture.componentInstance.value = [
      { id: 'HP:0004322', name: 'Short stature', category: 'Growth', categoryCount: 2 },
      { id: 'HP:0000252', name: 'Microcephaly', category: 'Head and neck', categoryCount: 1 },
      { id: 'HP:0001510', name: 'Growth delay', category: 'Growth', categoryCount: 2 },
    ];
    fixture.detectChanges();

    expect(subheaderText()).toEqual(['Growth (2)', 'Head and neck (1)']);
  });

  it('orders groups alphabetically when no explicit order is given', () => {
    fixture.componentInstance.value = [
      { id: 'HP:0001250', name: 'Seizure', category: 'Nervous System', categoryCount: 1 },
      { id: 'HP:0004322', name: 'Short stature', category: 'Growth', categoryCount: 1 },
      { id: 'HP:0000007', name: 'Autosomal recessive inheritance', category: 'Inheritance', categoryCount: 1 },
    ];
    fixture.detectChanges();

    expect(subheaderText()).toEqual(['Growth (1)', 'Inheritance (1)', 'Nervous System (1)']);
  });

  it('follows an explicit group order instead of sorting alphabetically', () => {
    fixture.componentInstance.groupOrder = ['Inheritance', 'Growth', 'Nervous System'];
    fixture.componentInstance.value = [
      { id: 'HP:0001250', name: 'Seizure', category: 'Nervous System', categoryCount: 1 },
      { id: 'HP:0004322', name: 'Short stature', category: 'Growth', categoryCount: 1 },
      { id: 'HP:0000007', name: 'Autosomal recessive inheritance', category: 'Inheritance', categoryCount: 1 },
    ];
    fixture.detectChanges();

    expect(subheaderText()).toEqual(['Inheritance (1)', 'Growth (1)', 'Nervous System (1)']);
  });

  it('sorts a group outside the explicit order last', () => {
    fixture.componentInstance.groupOrder = ['Inheritance', 'Growth'];
    fixture.componentInstance.value = [
      { id: 'HP:9999999', name: 'Unknown', category: 'Some New Category', categoryCount: 1 },
      { id: 'HP:0004322', name: 'Short stature', category: 'Growth', categoryCount: 1 },
    ];
    fixture.detectChanges();

    expect(subheaderText()).toEqual(['Growth (1)', 'Some New Category (1)']);
  });

  it('renders no subheaders when grouping is off', () => {
    fixture.componentInstance.groupRowsBy = undefined;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody td[colspan]')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Short stature');
  });
});

interface InheritanceRow {
  id: string;
  name: string;
  mode: string;
}

const AD_ROWS: InheritanceRow[] = [
  { id: 'AD-1', name: 'Dominant one', mode: 'AD' },
  { id: 'AD-2', name: 'Dominant two', mode: 'AD' },
];
const AR_ROWS: InheritanceRow[] = [{ id: 'AR-1', name: 'Recessive one', mode: 'AR' }];

@Component({
  standalone: true,
  imports: [AssociationsTableBlockComponent],
  template: `
    <app-associations-table-block
      anchorId="disease-associations"
      title="Disease Associations"
      [value]="value"
      [count]="count"
      [groupByOptions]="options"
      [chartable]="true"
      exportName="export-name"
      [globalFilterFields]="['id']"
      [sortOptions]="sortOptions"
    >
      <ng-template #headerCells>
        <th>Id</th>
      </ng-template>
      <ng-template #groupHeaderCells let-row let-count="count">
        <td colspan="1">{{ row.mode }} ({{ count }})</td>
      </ng-template>
      <ng-template #rowCells let-row>
        <td>{{ row.id }}</td>
      </ng-template>
    </app-associations-table-block>
  `,
})
class OptionsHostComponent {
  value: InheritanceRow[] = [...AD_ROWS, ...AR_ROWS];
  count?: number;
  sortOptions = [{ label: 'Id (Z-A)', field: 'id', order: -1 as const }];
  options: GroupByOption[] = [
    {
      label: 'None',
      rows: [...AD_ROWS, ...AR_ROWS],
      note: 'Ungrouped note',
    },
    {
      label: 'Inheritance',
      rows: [...AD_ROWS, ...AR_ROWS],
      groupField: 'mode',
      groupOrder: ['AR', 'AD'],
      summary: [
        { label: 'AD', count: 2 },
        { label: 'AR', count: 1 },
      ],
      note: 'Grouped note',
    },
  ];
}

describe('AssociationsTableBlockComponent group-by options', () => {
  let fixture: ComponentFixture<OptionsHostComponent>;
  let block: AssociationsTableBlockComponent;
  const el = () => fixture.nativeElement as HTMLElement;
  const subheaders = () => Array.from(el().querySelectorAll('tbody tr[data-group]')).map((r) => r.textContent?.trim());
  const toggleButtons = () => el().querySelectorAll('[role="group"] button');

  const choose = (label: string) => {
    block.selectedGroupBy = block.groupByOptions.find((o) => o.label === label);
    block.onGroupByChange();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OptionsHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(OptionsHostComponent);
    fixture.detectChanges();
    block = fixture.debugElement.children[0].componentInstance;
  });

  it('defaults to the first option and the table view', () => {
    expect(block.selectedGroupBy).toBe(block.groupByOptions[0]);
    expect(block.view).toBe('table');
    expect(el().querySelector('app-associations-bar-chart')).toBeNull();
  });

  it('shows the count input in the heading instead of the row count', () => {
    fixture.componentInstance.count = 5;
    fixture.detectChanges();
    expect(el().querySelector('h2')?.textContent).toContain('Disease Associations (5)');
  });

  describe('with more rows than the pagination threshold', () => {
    const bodyRows = () => el().querySelectorAll('tbody tr:not([data-group])');
    const nextPage = () => {
      el().querySelector<HTMLButtonElement>('.p-paginator-next').click();
      fixture.detectChanges();
    };

    beforeEach(() => {
      const rows = Array.from({ length: 130 }, (_, i) => ({ id: `ID-${i}`, name: `Row ${i}`, mode: i < 10 ? 'AR' : 'AD' }));
      const summary = [{ label: 'AD', count: 120 }, { label: 'AR', count: 10 }];
      fixture.componentInstance.options = [
        { label: 'None', rows },
        { label: 'Inheritance', rows, groupField: 'mode', groupOrder: ['AR', 'AD'], summary },
      ];
      fixture.detectChanges();
    });

    it('paginates the grouped table, repeating the group header with its full count on each page', () => {
      choose('Inheritance');
      expect(bodyRows()).toHaveLength(50);
      expect(subheaders()).toEqual(['AR (10)', 'AD (120)']);

      nextPage();
      expect(bodyRows()).toHaveLength(50);
      expect(subheaders()).toEqual(['AD (120)']);
    });

    it('returns to the first page and the default page size when the grouping changes', () => {
      choose('Inheritance');
      nextPage();

      choose('None');
      expect(bodyRows()).toHaveLength(10);
      expect(bodyRows()[0].textContent).toContain('ID-0');
    });

    it('shows every row of a small group chosen in the chart, from any page', () => {
      choose('Inheritance');
      nextPage();

      block.onBarSelect('AR');
      fixture.detectChanges();
      expect(el().querySelector('p-paginator')).toBeNull();
      expect(bodyRows()).toHaveLength(10);
    });

    it('paginates a large group chosen in the chart', () => {
      choose('Inheritance');
      block.onBarSelect('AD');
      fixture.detectChanges();
      expect(el().querySelector('p-paginator')).not.toBeNull();
      expect(bodyRows()).toHaveLength(50);
    });

    it('keeps the paginator while typed text narrows the rows', fakeAsync(() => {
      choose('Inheritance');
      nextPage();
      block.onFilterInput('ID-129');
      tick(300);
      fixture.detectChanges();
      expect(bodyRows()).toHaveLength(1);
      expect(el().querySelector('p-paginator')).not.toBeNull();
    }));
  });

  it('shows no paginator for a small grouped table', () => {
    expect(el().querySelector('p-paginator')).not.toBeNull();
    choose('Inheritance');
    expect(el().querySelector('p-paginator')).toBeNull();
  });

  it('prefixes the closed selects with what they control', async () => {
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el().querySelector('p-select[placeholder="Group by"]')?.textContent).toContain('Group by: None');

    block.selectedSort = block.sortOptions[0];
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el().querySelector('p-select[placeholder="Sort by"]')?.textContent).toContain('Sort by: Id (Z-A)');
  });

  it('styles the group subheader cells through the row', () => {
    choose('Inheritance');

    const row = el().querySelector('tbody tr[data-group]');
    expect(row?.className).toContain('[&>td]:bg-jslate-700');
    expect(row?.className).toContain('[&>td]:text-white');
    expect(row?.className).toContain('[&>td]:font-semibold');
  });

  it('follows the filter box in the subheader counts', fakeAsync(() => {
    choose('Inheritance');
    expect(subheaders()).toEqual(['AR (1)', 'AD (2)']);

    block.onFilterInput('AD-1');
    tick(300);
    fixture.detectChanges();
    expect(subheaders()).toEqual(['AD (1)']);
  }));

  it('resets the sort and keeps the chart view when the group by changes to another charted option', () => {
    block.groupByOptions[0].summary = [{ label: 'AD', count: 2 }];
    block.selectedSort = block.sortOptions[0];
    block.onSortChange();
    block.view = 'chart';

    choose('Inheritance');

    expect(block.selectedSort).toBe(block.defaultSort);
    expect(block.sortField).toBeUndefined();
    expect(block.view).toBe('chart');
    expect(el().querySelector('app-associations-bar-chart')).not.toBeNull();
  });

  it('falls back to the table when the group by changes to an option without a chart', () => {
    choose('Inheritance');
    block.view = 'chart';

    choose('None');

    expect(block.view).toBe('table');
    expect(el().querySelector('app-associations-bar-chart')).toBeNull();
  });

  it('preselects Default in the Sort by dropdown', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el().querySelector('p-select[placeholder="Sort by"]')?.textContent).toContain('Sort by: Default');
  });

  describe('Sort by Default', () => {
    const ids = () => Array.from(el().querySelectorAll('tbody tr:not([data-group]) td')).map((td) => td.textContent?.trim());
    const pick = (option: SortOption) => {
      block.selectedSort = option;
      block.onSortChange();
      fixture.detectChanges();
    };

    it('is listed first, ahead of the page options', () => {
      expect(block.sortChoices.map((option) => option.label)).toEqual(['Default', 'Id (Z-A)']);
    });

    it('shows as the closed select value once chosen', async () => {
      pick(block.sortChoices[0]);
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el().querySelector('p-select[placeholder="Sort by"]')?.textContent).toContain('Sort by: Default');
    });

    it('restores the page row order and leaves the page rows untouched', () => {
      pick(block.sortChoices[1]);
      expect(ids()).toEqual(['AR-1', 'AD-2', 'AD-1']);

      pick(block.sortChoices[0]);

      expect(ids()).toEqual(['AD-1', 'AD-2', 'AR-1']);
      expect(block.sortField).toBeUndefined();
      expect(block.sortOrder).toBe(1);
      expect((block.groupByOptions[0].rows as InheritanceRow[]).map((row) => row.id)).toEqual(['AD-1', 'AD-2', 'AR-1']);
    });

  it('restores the grouped order after a sort on a field other than the grouped one', () => {
    const ranked = [
      { id: 'AD-1', mode: 'AD', rank: 1 },
      { id: 'AD-2', mode: 'AD', rank: 1 },
      { id: 'AR-1', mode: 'AR', rank: 0 },
    ];
    block.groupByOptions[0] = { label: 'None', rows: ranked, groupField: 'mode', groupOrder: ['AD', 'AR'] };
    block.sortOptions = [{ label: 'By rank', field: 'rank', order: 1 }];
    block.ngOnChanges();
    fixture.detectChanges();
    expect(ids()).toEqual(['AD-1', 'AD-2', 'AR-1']);

    pick(block.sortChoices[1]);
    expect(ids()).toEqual(['AR-1', 'AD-1', 'AD-2']);

    pick(block.sortChoices[0]);
    expect(ids()).toEqual(['AD-1', 'AD-2', 'AR-1']);
  });

    it('keeps the filter applied after choosing Default', fakeAsync(() => {
      pick(block.sortChoices[1]);
      block.onFilterInput('AD-1');
      tick(300);
      fixture.detectChanges();

      pick(block.sortChoices[0]);

      expect(ids()).toEqual(['AD-1']);
    }));
  });

  describe('Sort by', () => {
    const sortSelect = () => el().querySelector('p-select[placeholder="Sort by"]');

    it('is rendered when the first option is selected', () => {
      expect(sortSelect()).not.toBeNull();
    });

    it('is hidden after selecting the second option', () => {
      choose('Inheritance');
      expect(sortSelect()).toBeNull();
    });

    it('comes back when the first option is selected again', () => {
      choose('Inheritance');
      choose('None');
      expect(sortSelect()).not.toBeNull();
    });

    it('is hidden in chart view', () => {
      block.groupByOptions[0].summary = [{ label: 'AD', count: 2 }];
      fixture.detectChanges();
      (toggleButtons()[1] as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(block.view).toBe('chart');
      expect(sortSelect()).toBeNull();
    });
  });

  describe('sortRows with a multi-sort request', () => {
    const rank = (n: number) => ({ id: `r${n}`, mode: n < 2 ? 'AD' : 'AR', rank: n });
    const sortedBy = (multiSortMeta: { field: string; order: number }[]) => {
      const data = [rank(1), rank(2), rank(0)];
      block.sortRows({ data, multiSortMeta });
      return data.map((row) => row.rank);
    };

    beforeEach(() => {
      choose('Inheritance');
      block.sortField = 'rank';
    });

    it('orders rows by the entry for the sort field, ignoring the grouped field', () => {
      expect(sortedBy([{ field: 'mode', order: 1 }, { field: 'rank', order: -1 }])).toEqual([2, 1, 0]);
      expect(sortedBy([{ field: 'mode', order: 1 }, { field: 'rank', order: 1 }])).toEqual([0, 1, 2]);
    });

    it('leaves rows unchanged when no entry is for the sort field', () => {
      expect(sortedBy([{ field: 'mode', order: 1 }])).toEqual([1, 2, 0]);
    });
  });

  it('disables the chart button while the option has no summary and enables it when it has one', () => {
    const chartButton = () => toggleButtons()[1] as HTMLButtonElement;
    expect(toggleButtons()).toHaveLength(2);
    expect(toggleButtons()[0].hasAttribute('aria-disabled')).toBe(false);
    expect(chartButton().getAttribute('aria-disabled')).toBe('true');
    expect(chartButton().getAttribute('aria-label')).toContain(block.chartDisabledHint);

    chartButton().click();
    fixture.detectChanges();
    expect(block.view).toBe('table');

    choose('Inheritance');
    expect(chartButton().hasAttribute('aria-disabled')).toBe(false);
    expect(chartButton().getAttribute('aria-label')).toBe('Chart view');
  });

  it('shows the hint on the disabled chart button only', () => {
    const tooltips = () => fixture.debugElement.queryAll(By.css('[role="group"] button')).map((d) => d.injector.get(Tooltip).content);
    expect(tooltips()).toEqual([undefined, block.chartDisabledHint]);
    choose('Inheritance');
    expect(tooltips()).toEqual([undefined, undefined]);
  });

  it('places the toggle before the Group by dropdown', () => {
    const toggle = el().querySelector('[role="group"]');
    const groupBy = el().querySelector('p-select[placeholder="Group by"]');
    expect(toggle.compareDocumentPosition(groupBy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('hides the toggle when no option has a non-empty summary', () => {
    block.groupByOptions[1].summary = [];
    choose('Inheritance');
    expect(toggleButtons()).toHaveLength(0);
  });

  it('creates the chart only in chart view and passes the export name', () => {
    choose('Inheritance');
    (toggleButtons()[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    const chart = el().querySelector('app-associations-bar-chart');
    expect(chart).not.toBeNull();
    const chartInstance = fixture.debugElement.query(By.css('app-associations-bar-chart')).componentInstance;
    expect(chartInstance.exportName).toBe('export-name');
    expect(chartInstance.data).toBe(block.groupByOptions[1].summary);
    expect(toggleButtons()[1].getAttribute('aria-pressed')).toBe('true');
    expect(block.view).toBe('chart');

    (toggleButtons()[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el().querySelector('app-associations-bar-chart')).toBeNull();
  });

  it('switches to the table when the chart emits a bar select', () => {
    choose('Inheritance');
    (toggleButtons()[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    const chart: { barSelect: EventEmitter<string> } = fixture.debugElement.query(
      By.css('app-associations-bar-chart'),
    ).componentInstance;

    chart.barSelect.emit('AD');
    fixture.detectChanges();

    expect(block.view).toBe('table');
    expect(el().querySelector('app-associations-bar-chart')).toBeNull();
  });

  it('hides the filter box in chart view but keeps it in the DOM', () => {
    const filter = () => el().querySelector('p-iconfield') as HTMLElement;
    choose('Inheritance');
    expect(filter().style.display).toBe('');

    (toggleButtons()[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(filter()).not.toBeNull();
    expect(filter().style.display).toBe('none');
    expect(filter().querySelector('input')).not.toBeNull();
  });

  it('falls back to the table when the selected option disappears while in chart view', () => {
    choose('Inheritance');
    (toggleButtons()[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(block.view).toBe('chart');

    fixture.componentInstance.options = [{ label: 'None', rows: [...AD_ROWS, ...AR_ROWS] }];
    fixture.detectChanges();

    expect(block.view).toBe('table');
    expect(el().querySelector('app-associations-bar-chart')).toBeNull();
    expect((el().querySelector('p-table') as HTMLElement).parentElement.hidden).toBe(false);
  });

  it('gives the view toggle buttons a visible keyboard focus ring', () => {
    choose('Inheritance');
    toggleButtons().forEach((button) => expect(button.className).toContain('focus-visible:outline-primary'));
  });

  describe('selecting a bar', () => {
    const input = () => el().querySelector('p-iconfield input') as HTMLInputElement;
    const type = (text: string) => {
      input().value = text;
      input().dispatchEvent(new Event('input'));
      fixture.detectChanges();
      tick(300);
      fixture.detectChanges();
    };
    const select = (label: string) => {
      block.view = 'chart';
      fixture.detectChanges();
      block.onBarSelect(label);
      fixture.detectChanges();
    };

    beforeEach(() => choose('Inheritance'));

    it('shows only that group and puts its name in the filter box', () => {
      select('AD');
      expect(block.view).toBe('table');
      expect(input().value).toBe('AD');
      expect(subheaders()).toEqual(['AD (2)']);
    });

    it('leaves out groups whose name merely contains the selected one', () => {
      const rows = [...AD_ROWS, { id: 'X-1', name: 'Imprinted', mode: 'AD with imprinting' }];
      const summary = [{ label: 'AD', count: 2 }, { label: 'AD with imprinting', count: 1 }];
      fixture.componentInstance.options = [{ label: 'Inheritance', rows, groupField: 'mode', summary }];
      fixture.detectChanges();
      select('AD');
      expect(subheaders()).toEqual(['AD (2)']);
    });

    it('replaces typed text', fakeAsync(() => {
      type('AD-1');
      select('AR');
      expect(input().value).toBe('AR');
      expect(subheaders()).toEqual(['AR (1)']);
    }));

    it('shows every group again once the filter box is emptied', fakeAsync(() => {
      select('AD');
      type('');
      expect(subheaders()).toEqual(['AR (1)', 'AD (2)']);
    }));

    it('searches every group, including group names, once the text is edited', fakeAsync(() => {
      select('AD');
      type('ar');
      expect(subheaders()).toEqual(['AR (1)']);
    }));

    it('clears the selection when the group by changes, but keeps typed text', fakeAsync(() => {
      select('AD');
      choose('None');
      expect(input().value).toBe('');
      expect(block.tableRows).toHaveLength(3);

      type('AD-1');
      choose('Inheritance');
      expect(input().value).toBe('AD-1');
      expect(subheaders()).toEqual(['AD (1)']);
    }));

    it('clears the selection when its group no longer exists', () => {
      select('AD');
      fixture.componentInstance.options = [{ label: 'None', rows: [...AD_ROWS, ...AR_ROWS] }];
      fixture.detectChanges();
      expect(input().value).toBe('');
      expect(block.tableRows).toHaveLength(3);
    });
  });

  it('renders the note of the active option', () => {
    expect(el().textContent).toContain('Ungrouped note');
    choose('Inheritance');
    expect(el().textContent).toContain('Grouped note');
    expect(el().textContent).not.toContain('Ungrouped note');
  });
});

describe('AssociationsTableBlockComponent without the new inputs', () => {
  it('renders no group-by select or toggle, paginates, and counts value.length', async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.value = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, name: `n${i}` }));
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('p-select:not(.p-paginator-rpp-dropdown)')).toBeNull();
    expect(el.querySelector('[role="group"]')).toBeNull();
    expect(el.querySelector('p-paginator')).not.toBeNull();
    expect(el.querySelector('h2')?.textContent).toContain('(12)');
  });
});
