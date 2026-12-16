import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { SearchService } from '../service/search.service';
import { SearchFormComponent } from './search-form.component';

@Component({ template: '' })
class StubPageComponent {}

const EXPECTED_POPULAR_SEARCHES = [
  { label: 'Long Fingers', href: '/term/HP:0100807' },
  { label: 'FBN1', href: '/gene/NCBIGene:2200' },
  { label: 'Marfan Syndrome', href: '/disease/OMIM:154700' },
];

describe('SearchFormComponent', () => {
  let fixture: ComponentFixture<SearchFormComponent>;
  let component: SearchFormComponent;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchFormComponent],
      providers: [
        provideRouter([{ path: '**', component: StubPageComponent }]),
        provideNoopAnimations(),
        { provide: SearchService, useValue: { searchAll: () => EMPTY } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchFormComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  function popularSearchLinks(): HTMLAnchorElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('a[href]'));
  }

  it('renders each popular search as a link to its entity page', () => {
    const links = popularSearchLinks().map((link) => ({
      label: link.textContent?.trim(),
      href: link.getAttribute('href'),
    }));

    expect(links).toEqual(EXPECTED_POPULAR_SEARCHES);
  });

  it('styles each popular search as a PrimeNG link button, not a filled button', () => {
    for (const link of popularSearchLinks()) {
      expect(link.classList).toContain('p-button');
      expect(link.classList).toContain('p-button-link');
    }
  });

  it('hides the popular searches when showPopularSearches is false', () => {
    fixture.componentRef.setInput('showPopularSearches', false);
    fixture.detectChanges();

    expect(popularSearchLinks()).toHaveLength(0);
  });

  it.each(EXPECTED_POPULAR_SEARCHES)('navigates straight to $href when "$label" is clicked, without searching', async ({ label, href }) => {
    const submitSearch = jest.spyOn(component, 'submitSearch');
    const searchEmitted = jest.fn();
    component.search.subscribe(searchEmitted);
    const navigate = jest.spyOn(router, 'navigate');

    const link = popularSearchLinks().find((a) => a.textContent?.trim() === label);
    link?.click();
    await fixture.whenStable();

    expect(router.url).toBe(href);
    expect(submitSearch).not.toHaveBeenCalled();
    expect(searchEmitted).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalledWith(['/search'], expect.anything());
  });
});
