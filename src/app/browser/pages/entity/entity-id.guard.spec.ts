import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EntityType } from '../../models/models';
import { entityIdGuard } from './entity-id.guard';

@Component({ template: '' })
class StubPageComponent {}

describe('entityIdGuard', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'term/:id', component: StubPageComponent, canActivate: [entityIdGuard], data: { entityType: EntityType.PHENOTYPE } },
          { path: 'disease/:id', component: StubPageComponent, canActivate: [entityIdGuard], data: { entityType: EntityType.DISEASE } },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it('lets a canonical id through', async () => {
    await harness.navigateByUrl('/term/HP:0001250');
    expect(router.url).toBe('/term/HP:0001250');
  });

  it('redirects a malformed term id to the canonical URL', async () => {
    await harness.navigateByUrl('/term/hp_1250');
    expect(router.url).toBe('/term/HP:0001250');
  });

  it('keeps query params and fragment when redirecting', async () => {
    await harness.navigateByUrl('/disease/mim:154700?lang=en#genes');
    expect(router.url).toBe('/disease/OMIM:154700?lang=en#genes');
  });

  it('does not redirect a bare disease number', async () => {
    await harness.navigateByUrl('/disease/154700');
    expect(router.url).toBe('/disease/154700');
  });
});
