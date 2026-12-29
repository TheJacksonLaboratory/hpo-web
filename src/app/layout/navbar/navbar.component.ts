import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MenuItem, MenuItemCommandEvent } from 'primeng/api';
import { MenubarModule } from 'primeng/menubar';
import { ClinicalClipboardComponent } from '../clinical-clipboard/clinical-clipboard.component';

/** A top-level navbar link; `iconEnd` places the icon after the label. */
interface NavbarItem extends MenuItem {
  iconEnd?: boolean;
}

/** DOM id of the home page's tools section. */
const TOOLS_ANCHOR = 'tools';

/**
 * HPO top navigation bar: logo, the site's main links, and the Clinical Clipboard button.
 *
 * Built on PrimeNG's menubar, which collapses the links into a hamburger menu below 960px.
 */
@Component({
  selector: 'app-navbar',
  imports: [MenubarModule, RouterLink, ClinicalClipboardComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
  encapsulation: ViewEncapsulation.None,
})
export class NavbarComponent {
  private readonly router = inject(Router);

  readonly items: NavbarItem[] = [
    { label: 'Data', routerLink: 'data' },
    { label: 'Tools', badge: 'Soon', url: `/#${TOOLS_ANCHOR}`, command: (event) => this.showTools(event) },
    {
      label: 'Documentation',
      icon: 'pi pi-external-link',
      iconEnd: true,
      url: 'https://obophenotype.github.io/human-phenotype-ontology/',
      target: '_blank',
    },
  ];

  /**
   * Scrolls to the home page's tools section, opening the home page first when the
   * section is not on the current page. The scroll is instant when the reader prefers
   * reduced motion. Clicks with a modifier key are left to the browser.
   *
   * @param event The menu item's click.
   */
  private showTools({ originalEvent }: MenuItemCommandEvent): void {
    const click = originalEvent as MouseEvent | undefined;
    if (click?.metaKey || click?.ctrlKey || click?.shiftKey) {
      return;
    }
    click?.preventDefault();

    const section = document.getElementById(TOOLS_ANCHOR);
    if (!section) {
      this.router.navigate(['/'], { fragment: TOOLS_ANCHOR });
      return;
    }
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }
}
