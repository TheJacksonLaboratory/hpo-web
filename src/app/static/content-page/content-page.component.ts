import { Component, Input } from '@angular/core';

/**
 * Page layout for the site's text pages (License, Funding, Citation, Disclaimer,
 * Contact, Feedback): a padded, centered column with a left-aligned page title,
 * matching the Data page. The page's own content is projected below the title.
 */
@Component({
  selector: 'app-content-page',
  standalone: true,
  template: `
    <section class="w-full max-w-[900px] mx-auto px-6 md:px-12 py-16 md:py-20 flex flex-col gap-6 text-base leading-relaxed text-[#222]">
      <h1 class="text-4xl font-extrabold text-[#222] m-0">{{ heading }}</h1>
      <ng-content />
    </section>
  `,
})
export class ContentPageComponent {
  /** Page title shown as the `h1`. */
  @Input({ required: true }) heading: string;
}
