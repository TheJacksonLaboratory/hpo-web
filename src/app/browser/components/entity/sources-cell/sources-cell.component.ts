import { ChangeDetectorRef, Component, ElementRef, Input, QueryList, ViewChildren } from '@angular/core';

/** One provenance entry: the text shown and the page it links to. */
export interface PhenotypeSource {
  /** Text shown for the entry, e.g. `PubMed` or `PMID:12345`. */
  label: string;
  /** URL the entry links to. */
  href: string;
}

/**
 * An inline, space-separated list of source links for a table cell. Shows the
 * first {@link max} entries followed by a `+N more` button that reveals the rest in place.
 */
@Component({
  selector: 'app-sources-cell',
  standalone: true,
  templateUrl: './sources-cell.component.html',
})
export class SourcesCellComponent {
  /** The entries to list, in display order. */
  @Input() sources: PhenotypeSource[] = [];

  /** The number of entries shown before the `+N more` button. */
  @Input() max = 3;

  /** True once the `+N more` button has been clicked. */
  expanded = false;

  @ViewChildren('link') private links: QueryList<ElementRef<HTMLAnchorElement>>;

  constructor(private changeDetector: ChangeDetectorRef) {}

  /** Reveals every entry and moves focus to the first one that was hidden. */
  expand(): void {
    this.expanded = true;
    this.changeDetector.detectChanges();
    this.links.get(this.max)?.nativeElement.focus();
  }
}
