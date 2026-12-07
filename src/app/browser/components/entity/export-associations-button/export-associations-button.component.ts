import { Component, Input } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { Menu } from 'primeng/menu';
import { environment } from '../../../../../environments/environment';

/** Menu label and download path segment for each supported `counts` key. */
const DOWNLOADS: Record<string, { label: string; path: string }> = {
  terms: { label: 'Phenotypes', path: 'phenotype' },
  diseases: { label: 'Diseases', path: 'disease' },
  genes: { label: 'Genes', path: 'gene' },
};

/**
 * Button that opens a dropdown of the current entity's association sets and
 * downloads the chosen set as a spreadsheet.
 */
@Component({
  selector: 'app-export-associations-button',
  standalone: true,
  imports: [ButtonDirective, Menu],
  templateUrl: './export-associations-button.component.html',
})
export class ExportAssociationsButtonComponent {
  /** Entity id whose associations are downloaded. */
  @Input() id: string;

  /**
   * Row count per association set, keyed by `terms`, `diseases` or `genes`.
   * Each key becomes a menu item, disabled when its count is zero; unknown
   * keys are ignored.
   */
  @Input() counts: Record<string, number> = {};

  /** Menu items for the current `id` and `counts`, rebuilt each time the menu opens. */
  items: MenuItem[] = [];

  /** True when there is nothing to export, i.e. every count is zero. */
  get disabled(): boolean {
    return Object.values(this.counts).every((count) => !count);
  }

  /**
   * Rebuilds the menu items and toggles the popup menu.
   *
   * @param menu The popup menu to toggle.
   * @param event The click event the menu positions itself against.
   */
  toggleMenu(menu: Menu, event: Event): void {
    this.items = Object.entries(this.counts)
      .filter(([key]) => key in DOWNLOADS)
      .map(([key, count]) => ({
        label: DOWNLOADS[key].label,
        disabled: !count,
        command: () => this.download(DOWNLOADS[key].path),
      }));
    menu.toggle(event);
  }

  /**
   * Starts the download of one association set for the current entity.
   *
   * @param path Association type segment of the download URL (`phenotype`, `disease` or `gene`).
   */
  private download(path: string): void {
    window.open(`${environment.ONTOLOGY_NETWORK_ANNOTATION_API}${this.id}/download/${path}`, '_self');
  }
}
