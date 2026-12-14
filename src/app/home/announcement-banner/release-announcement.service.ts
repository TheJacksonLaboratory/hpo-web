import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { Announcement } from './announcement.model';

interface GitHubRelease {
  tag_name: string;
  html_url: string;
  body?: string | null;
}

/** One `<summary>Label: N</summary>` count from the release notes, e.g. "HPO terms added: 124". */
interface ReleaseChangeCount {
  label: string;
  count: number;
}

const DEFAULT_BODY = 'A new version of the Human Phenotype Ontology is now available.';

const SUMMARY_COUNT = /<summary>\s*([^<:]+?):\s*([\d,]+)\s*<\/summary>/g;

/**
 * Collects every `<summary>Label: N</summary>` count from GitHub release-notes markdown,
 * in the order they appear. Returns an empty array when the notes are missing or have none.
 */
function parseChangeCounts(notes: string | null | undefined): ReleaseChangeCount[] {
  if (!notes) {
    return [];
  }
  return Array.from(notes.matchAll(SUMMARY_COUNT), ([, label, count]) => ({
    label: label.trim(),
    count: Number(count.replace(/,/g, '')),
  }));
}

/**
 * Formats change counts as sentence fragments, e.g. "HPO terms added" / 124 becomes
 * "124 terms added".
 */
function describeChangeCount({ label, count }: ReleaseChangeCount): string {
  const phrase = label.replace(/^HPO terms\b/, 'terms');
  return `${count.toLocaleString('en-US')} ${phrase.charAt(0).toLowerCase()}${phrase.slice(1)}`;
}

/**
 * Builds the announcement body, listing the release's non-zero change counts. Falls back to the
 * generic body when the notes have no counts, or only zero counts.
 */
function releaseBody(notes: string | null | undefined): string {
  const counts = parseChangeCounts(notes).filter(({ count }) => count > 0);
  if (counts.length === 0) {
    return DEFAULT_BODY;
  }
  return `${DEFAULT_BODY.slice(0, -1)}: ${counts.map(describeChangeCount).join(', ')}.`;
}

@Injectable({ providedIn: 'root' })
export class ReleaseAnnouncementService {
  private http = inject(HttpClient);

  private readonly apiUrl =
    'https://api.github.com/repos/obophenotype/human-phenotype-ontology/releases/latest';

  fetch(): Observable<Announcement[]> {
    return this.http.get<GitHubRelease>(this.apiUrl).pipe(
      map((release) => [
        {
          id: `release-${release.tag_name}`,
          type: 'release' as const,
          title: `HPO ${release.tag_name} Released`,
          body: releaseBody(release.body),
          link: {
            label: 'release notes',
            href: release.html_url,
            external: true,
          },
          severity: 'info' as const,
          dismissTtlDays: 365,
        },
      ]),
      catchError(() => of([]))
    );
  }
}
