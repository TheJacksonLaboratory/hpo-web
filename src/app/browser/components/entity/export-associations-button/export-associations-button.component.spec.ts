import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { environment } from '../../../../../environments/environment';
import { ExportAssociationsButtonComponent } from './export-associations-button.component';

describe('ExportAssociationsButtonComponent', () => {
  let fixture: ComponentFixture<ExportAssociationsButtonComponent>;
  let component: ExportAssociationsButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExportAssociationsButtonComponent],
      providers: [provideNoopAnimations()],
    }).compileComponents();

    fixture = TestBed.createComponent(ExportAssociationsButtonComponent);
    component = fixture.componentInstance;
    component.id = 'OMIM:619340';
  });

  function click(): void {
    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();
  }

  it('is disabled when every count is zero', () => {
    component.counts = { genes: 0, terms: 0 };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
  });

  it('is enabled when at least one count is non-zero', () => {
    component.counts = { genes: 0, terms: 3 };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(false);
  });

  it('offers one item per count, disabling the empty ones', () => {
    component.counts = { genes: 0, terms: 4 };
    fixture.detectChanges();
    click();

    expect(component.items.map(({ label, disabled }) => ({ label, disabled }))).toEqual([
      { label: 'Genes', disabled: true },
      { label: 'Phenotypes', disabled: false },
    ]);
  });

  it('ignores count keys it cannot download', () => {
    component.counts = { diseases: 1, other: 5 };
    fixture.detectChanges();
    click();

    expect(component.items.map((item) => item.label)).toEqual(['Diseases']);
  });

  it('opens the download URL for the chosen association set', () => {
    const open = jest.spyOn(window, 'open').mockImplementation(() => null);
    component.counts = { terms: 4 };
    fixture.detectChanges();
    click();

    component.items[0].command!({});

    expect(open).toHaveBeenCalledWith(
      `${environment.ONTOLOGY_NETWORK_ANNOTATION_API}OMIM:619340/download/phenotype`,
      '_self',
    );
    open.mockRestore();
  });
});
