import { Routes } from '@angular/router';
import { ContactComponent } from './resources/contact/contact.component';
import { CitationComponent } from './resources/citation/citation.component';
import { LicenseComponent } from './resources/license/license.component';
import { DisclaimerComponent } from './resources/disclaimer/disclaimer.component';
import { FundingComponent } from './resources/funding/funding.component';
import { FeedbackComponent } from './feedback/feedback.component';
import { externalRedirect } from '../shared/external-redirect.guard';

/** The clinician FAQ on the HPO documentation site, which replaced the in-app FAQ page. */
const ONTOLOGY_FAQ_URL = 'https://obophenotype.github.io/human-phenotype-ontology/clinicians/FAQs/';

export const staticRoutes: Routes = [
  { path: 'about', redirectTo: '/' },
  { path: 'citation', component: CitationComponent },
  { path: 'contact', component: ContactComponent },
  { path: 'license', component: LicenseComponent },
  { path: 'faq', canActivate: [externalRedirect(ONTOLOGY_FAQ_URL)], children: [] },
  { path: 'faq/:id', canActivate: [externalRedirect(ONTOLOGY_FAQ_URL)], children: [] },
  { path: 'resources/faq', canActivate: [externalRedirect(ONTOLOGY_FAQ_URL)], children: [] },
  { path: 'funding', component: FundingComponent },
  { path: 'data', loadChildren: () => import('./data/data.routes').then(m => m.dataRoutes) },
  // The legacy tool pages were removed; the home page's tool section replaces them.
  { path: 'tools', children: [{ path: '**', redirectTo: '/' }] },
  { path: 'disclaimer', component: DisclaimerComponent },
  { path: 'feedback', component: FeedbackComponent }
];
