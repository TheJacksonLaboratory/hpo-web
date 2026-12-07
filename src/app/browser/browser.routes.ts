import { Routes } from '@angular/router';

export const browserRoutes: Routes = [
  // Backwards compatibility: term/disease/gene pages moved to top-level routes.
  { path: 'term/:id', redirectTo: '/term/:id' },
  { path: 'disease/:id', redirectTo: '/disease/:id' },
  { path: 'gene/:id', redirectTo: '/gene/:id' },
  // Backwards compatibility: search moved to the top-level /search route.
  // A plain string redirectTo drops query params, so this preserves q/navFilter.
  {
    path: 'search',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) => {
      const params = new URLSearchParams(queryParams as Record<string, string>).toString();
      return params ? `/search?${params}` : '/search';
    }
  }
];
