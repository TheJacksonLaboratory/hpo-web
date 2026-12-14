import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { ReleaseAnnouncementService } from './release-announcement.service';

describe('ReleaseAnnouncementService', () => {
  const apiUrl =
    'https://api.github.com/repos/obophenotype/human-phenotype-ontology/releases/latest';

  let service: ReleaseAnnouncementService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ReleaseAnnouncementService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ReleaseAnnouncementService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('maps a GitHub release payload to an announcement', (done) => {
    service.fetch().subscribe((result) => {
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'release-v2026.04.01',
        type: 'release',
        title: 'HPO v2026.04.01 Released',
        body: 'A new version of the Human Phenotype Ontology is now available.',
        link: {
          label: 'release notes',
          href: 'https://github.com/obophenotype/human-phenotype-ontology/releases/tag/v2026.04.01',
          external: true,
        },
        severity: 'info',
        dismissTtlDays: 365,
      });
      done();
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush({
      tag_name: 'v2026.04.01',
      html_url:
        'https://github.com/obophenotype/human-phenotype-ontology/releases/tag/v2026.04.01',
    });
  });

  it('lists the change counts from the release notes in the body', (done) => {
    service.fetch().subscribe((result) => {
      expect(result[0].body).toBe(
        'A new version of the Human Phenotype Ontology is now available: ' +
          '1,124 terms added, 254 synonyms added, 51 text definitions changed, ' +
          '19 terms obsoleted with replacement.'
      );
      done();
    });

    httpMock.expectOne(apiUrl).flush({
      tag_name: 'v2026-12-09',
      html_url: 'https://github.com/obophenotype/human-phenotype-ontology/releases/tag/v2026-12-09',
      body: [
        '## Content changes',
        '<details>',
        '<summary>HPO terms added: 1,124</summary>',
        '',
        '| Term |',
        '| Craniotabes (HP:6001558) |',
        '</details>',
        '<details>',
        '<summary>Synonyms added: 254</summary>',
        '</details>',
        '<details>',
        '<summary>HPO terms renamed: 0</summary>',
        '</details>',
        '<details>',
        '<summary>Text definitions changed: 51</summary>',
        '</details>',
        '<details>',
        '<summary>HPO terms obsoleted with replacement: 19</summary>',
        '</details>',
        '## Other',
      ].join('\n'),
    });
  });

  it('falls back to the generic body when the notes have no change counts', (done) => {
    service.fetch().subscribe((result) => {
      expect(result[0].body).toBe(
        'A new version of the Human Phenotype Ontology is now available.'
      );
      done();
    });

    httpMock.expectOne(apiUrl).flush({
      tag_name: 'v2026-12-09',
      html_url: 'https://github.com/obophenotype/human-phenotype-ontology/releases/tag/v2026-12-09',
      body: '## Other\n<details><summary>Show details</summary></details>',
    });
  });

  it('falls back to the generic body when every change count is zero', (done) => {
    service.fetch().subscribe((result) => {
      expect(result[0].body).toBe(
        'A new version of the Human Phenotype Ontology is now available.'
      );
      done();
    });

    httpMock.expectOne(apiUrl).flush({
      tag_name: 'v2026-12-09',
      html_url: 'https://github.com/obophenotype/human-phenotype-ontology/releases/tag/v2026-12-09',
      body: [
        '## Content changes',
        '<details><summary>HPO terms added: 0</summary></details>',
        '<details><summary>Synonyms added: 0</summary></details>',
      ].join('\n'),
    });
  });

  it('returns an empty array when the GitHub API fails', (done) => {
    service.fetch().subscribe((result) => {
      expect(result).toEqual([]);
      done();
    });

    httpMock.expectOne(apiUrl).error(new ProgressEvent('network error'));
  });
});
