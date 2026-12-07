import { Component } from '@angular/core';
import { ContentPageComponent } from '../content-page/content-page.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';

@Component({
    selector: 'app-feedback',
    imports: [ContentPageComponent],
    templateUrl: './feedback.component.html'
})
export class FeedbackComponent {
  safeFormUrl: SafeResourceUrl;

  constructor(private sanitizer: DomSanitizer) {
    this.safeFormUrl = this.sanitizer.bypassSecurityTrustResourceUrl(environment.HPO_FEEDBACK_FORM_URL);
  }
}
