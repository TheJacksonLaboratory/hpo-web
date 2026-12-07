import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ButtonDirective } from 'primeng/button';
import { Skeleton } from 'primeng/skeleton';
import { EntityType, SimpleTerm, Term } from '../browser/models/models';
import {
  SearchResultCardComponent,
  SearchResultItem,
} from '../browser/pages/search-results/search-result-card/search-result-card.component';
import { SearchFormComponent } from '../shared/search/search-form/search-form.component';
import { SearchService } from '../shared/search/service/search.service';
import { EntityErrorState } from './not-found-state';

/** How many "did you mean" matches to show. */
const MAX_MATCHES = 3;

/** Reader-facing name and result category of each entity type. */
const ENTITY_INFO: Record<EntityType, { noun: string; category: SearchResultItem['category'] }> = {
  [EntityType.PHENOTYPE]: { noun: 'phenotype', category: 'term' },
  [EntityType.DISEASE]: { noun: 'disease', category: 'disease' },
  [EntityType.GENE]: { noun: 'gene', category: 'gene' },
};

/** Where to file a broken-link report on GitHub. */
const ISSUE_TRACKER = 'https://github.com/TheJacksonLaboratory/hpo-web/issues/new';

/**
 * Error page for unknown URLs and for entity pages whose entity failed to load.
 *
 * Shows "did you mean" matches for the missing id or path, a search box, and ways
 * to report the link. When an entity page hands over an {@link EntityErrorState}
 * whose `notFound` is false, shows a temporary-outage message with a retry instead.
 */
@Component({
  selector: 'app-no-page-found',
  standalone: true,
  imports: [ButtonDirective, RouterLink, Skeleton, SearchFormComponent, SearchResultCardComponent],
  templateUrl: './no-page-found.component.html',
})
export class NoPageFoundComponent implements OnInit {
  private router = inject(Router);
  private searchService = inject(SearchService);

  /** State from a failed entity page, or undefined for an unknown URL. */
  readonly entityError = this.router.currentNavigation()?.extras.state as EntityErrorState | undefined;

  /** True when an entity exists but could not be loaded, e.g. during an API outage. */
  readonly unavailable = this.entityError?.notFound === false;

  /** Text searched for matches: the missing id, or the last path segment as words. */
  readonly query = this.entityError?.id ?? queryFromPath(window.location.pathname);

  /** "Did you mean" matches, best first; empty when nothing matched. */
  matches: SearchResultItem[] = [];

  /** True while matches are being fetched. */
  loadingMatches = false;

  /** GitHub new-issue URL, prefilled with the broken link and where it was followed from. */
  readonly issueUrl = buildIssueUrl(window.location.href, document.referrer);

  /** Reader-facing name of the missing entity's type, e.g. `disease`, or undefined for a URL. */
  get entityNoun(): string | undefined {
    return this.entityError ? ENTITY_INFO[this.entityError.entityType].noun : undefined;
  }

  /** Fetches matches unless the page is reporting an outage or there is nothing to search for. */
  ngOnInit(): void {
    if (this.unavailable || !this.query) {
      return;
    }
    this.loadingMatches = true;
    this.searchService.searchAll(this.query, MAX_MATCHES).subscribe({
      next: ({ terms, diseases, genes }) => {
        this.matches = rankMatches(
          [
            ...terms.terms.map((term) => toItem('term', term, term.definition)),
            ...diseases.results.map((disease) => toItem('disease', disease)),
            ...genes.results.map((gene) => toItem('gene', gene)),
          ],
          this.entityError ? ENTITY_INFO[this.entityError.entityType].category : undefined,
        );
        this.loadingMatches = false;
      },
      error: () => (this.loadingMatches = false),
    });
  }

  /** Reloads the current URL, which still holds the entity that failed to load. */
  retry(): void {
    window.location.reload();
  }
}

/**
 * Turns the last segment of a URL path into search words.
 *
 * @param path A URL path, e.g. `/marfan-syndrome`.
 * @returns The segment with dashes and underscores as spaces, e.g. `marfan syndrome`, or `''`.
 */
function queryFromPath(path: string): string {
  const segment = path.split('/').filter(Boolean).pop() ?? '';
  try {
    return decodeURIComponent(segment).replace(/[-_]+/g, ' ').trim();
  } catch {
    return segment;
  }
}

/**
 * Builds a search-result card for one match.
 *
 * @param category Which entity page the card links to.
 * @param result The matched term, disease or gene.
 * @param description Text shown under the title; empty shows the card's placeholder.
 * @returns The card's view model.
 */
function toItem(category: SearchResultItem['category'], result: SimpleTerm | Term, description = ''): SearchResultItem {
  return {
    category,
    id: result.id,
    routerLink: `/${category}/${result.id}`,
    title: result.name,
    subtitle: result.id,
    matchingString: result.name,
    description,
  };
}

/**
 * Puts matches of the preferred category first and keeps the top few.
 *
 * @param items Matches in search order.
 * @param preferred Category to list first, or undefined to keep search order.
 * @returns At most {@link MAX_MATCHES} items.
 */
function rankMatches(items: SearchResultItem[], preferred?: SearchResultItem['category']): SearchResultItem[] {
  const ranked = preferred
    ? [...items.filter((item) => item.category === preferred), ...items.filter((item) => item.category !== preferred)]
    : items;
  return ranked.slice(0, MAX_MATCHES);
}

/**
 * Builds a prefilled GitHub new-issue link for a broken URL.
 *
 * @param url The URL that failed.
 * @param referrer The page the link was followed from, or `''` when unknown.
 * @returns The new-issue URL with title and body filled in.
 */
function buildIssueUrl(url: string, referrer: string): string {
  const body = `Broken link: ${url}\nFollowed from: ${referrer || 'unknown'}`;
  return `${ISSUE_TRACKER}?title=${encodeURIComponent(`Broken link: ${url}`)}&body=${encodeURIComponent(body)}`;
}
