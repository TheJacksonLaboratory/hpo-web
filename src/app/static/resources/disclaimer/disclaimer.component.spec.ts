import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { DisclaimerComponent } from './disclaimer.component';
import { ConsentService } from '../../../shared/consent/consent.service';

describe('DisclaimerComponent', () => {
  let component: DisclaimerComponent;
  let fixture: ComponentFixture<DisclaimerComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [DisclaimerComponent]
    })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(DisclaimerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('reopens the cookie banner from Cookie settings', () => {
    const consent = TestBed.inject(ConsentService);
    consent.decline();

    const button = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Cookie settings'
    )!;
    button.click();

    expect(consent.bannerVisible()).toBe(true);
    localStorage.clear();
  });
});
