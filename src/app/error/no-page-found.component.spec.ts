import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NEVER, Observable, of } from 'rxjs';
import { EntityType } from '../browser/models/models';
import { SearchFormComponent } from '../shared/search/search-form/search-form.component';
import { SearchService } from '../shared/search/service/search.service';
import { NoPageFoundComponent } from './no-page-found.component';
import { EntityErrorState } from './not-found-state';

/** Stands in for the real search form, which needs the full search stack. */
@Component({ selector: 'app-search-form', template: '' })
class SearchFormStubComponent {}

describe('NoPageFoundComponent', () => {
  let searchAll: jest.Mock;

  const results = {
    terms: { terms: [{ id: 'HP:0001166', name: 'Arachnodactyly', definition: 'Long fingers.' }] },
    diseases: { results: [{ id: 'OMIM:154700', name: 'Marfan syndrome' }] },
    genes: { results: [{ id: 'NCBIGene:2200', name: 'FBN1' }] },
  };

  function render(state?: EntityErrorState, search: Observable<unknown> = of(results)): HTMLElement {
    searchAll.mockReturnValue(search);
    TestBed.configureTestingModule({
      imports: [NoPageFoundComponent],
      providers: [provideRouter([]), { provide: SearchService, useValue: { searchAll } }],
    });
    TestBed.overrideComponent(NoPageFoundComponent, {
      remove: { imports: [SearchFormComponent] },
      add: { imports: [SearchFormStubComponent] },
    });
    jest
      .spyOn(TestBed.inject(Router), 'currentNavigation')
      .mockReturnValue(state ? ({ extras: { state } } as unknown as ReturnType<Router['currentNavigation']>) : null);
    const fixture = TestBed.createComponent(NoPageFoundComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';

  beforeEach(() => {
    searchAll = jest.fn();
  });

  it('names the missing entity and searches for its id', () => {
    const el = render({ entityType: EntityType.DISEASE, id: '154700', notFound: true });

    expect(el.querySelector('h1')?.textContent).toContain("We couldn't find disease 154700");
    expect(searchAll).toHaveBeenCalledWith('154700', 3);
  });

  it('lists matches of the missing entity type first', () => {
    const el = render({ entityType: EntityType.DISEASE, id: '154700', notFound: true });

    const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('app-search-result-card a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/disease/OMIM:154700', '/term/HP:0001166', '/gene/NCBIGene:2200']);
  });

  it('shows "Page not found" for an unknown URL', () => {
    const el = render();

    expect(el.querySelector('h1')?.textContent).toContain('Page not found');
  });

  it('shows no match list when nothing matched', () => {
    const empty = { terms: { terms: [] }, diseases: { results: [] }, genes: { results: [] } };
    const el = render({ entityType: EntityType.PHENOTYPE, id: 'HP:9999999', notFound: true }, of(empty));

    expect(text(el)).not.toContain('Did you mean');
  });

  it('shows skeletons while matches load', () => {
    const el = render({ entityType: EntityType.PHENOTYPE, id: 'HP:9999999', notFound: true }, NEVER);

    expect(el.querySelectorAll('p-skeleton').length).toBeGreaterThan(0);
  });

  it('offers a retry instead of matches when the entity is unavailable', () => {
    const el = render({ entityType: EntityType.GENE, id: 'NCBIGene:2200', notFound: false });

    expect(el.querySelector('h1')?.textContent).toContain('This gene is temporarily unavailable');
    expect(text(el)).toContain('Try again');
    expect(searchAll).not.toHaveBeenCalled();
  });

  it('links to the feedback form and a prefilled GitHub issue', () => {
    const el = render();

    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href') ?? '');
    expect(hrefs).toContain('/feedback');
    expect(hrefs.some((href) => href.startsWith('https://github.com/TheJacksonLaboratory/hpo-web/issues/new?title=Broken%20link'))).toBe(true);
  });
});
