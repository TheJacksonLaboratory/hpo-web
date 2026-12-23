import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AssociationsBarChartComponent } from './associations-bar-chart.component';

interface MockChartInstance {
  config: {
    type: string;
    data: { labels: string[]; datasets: { data: number[] }[] };
    options: {
      indexAxis: string;
      onClick: (event: unknown, elements: { index: number }[]) => void;
      onHover: (event: unknown, elements: { index: number }[], chart: { canvas: HTMLCanvasElement }) => void;
      plugins: { legend: { display: boolean } };
      scales: { x: { max: number; grid: { display: boolean } }; y: { grid: { display: boolean } } };
    };
    plugins: { afterDatasetsDraw: (chart: unknown) => void }[];
  };
  data: { labels: string[]; datasets: { data: number[] }[] };
  options: { scales: { x: { max: number } } };
  toBase64Image: jest.Mock;
  destroy: jest.Mock;
  update: jest.Mock;
}

const mockCreated: MockChartInstance[] = [];

jest.mock('chart.js', () => {
  class MockChart {
    static register = jest.fn();
    static defaults = { font: { size: 12, family: 'Helvetica' } };
    data: MockChartInstance['data'];
    options: MockChartInstance['options'];
    toBase64Image = jest.fn(() => 'data:image/png;base64,AAAA');
    destroy = jest.fn();
    update = jest.fn();

    constructor(
      _canvas: unknown,
      public config: MockChartInstance['config'],
    ) {
      this.data = config.data;
      this.options = config.options;
      mockCreated.push(this);
    }
  }
  return {
    Chart: MockChart,
    BarController: {},
    BarElement: {},
    CategoryScale: {},
    LinearScale: {},
    Tooltip: {},
  };
});

describe('AssociationsBarChartComponent', () => {
  let fixture: ComponentFixture<AssociationsBarChartComponent>;
  let component: AssociationsBarChartComponent;

  beforeEach(async () => {
    mockCreated.length = 0;
    await TestBed.configureTestingModule({ imports: [AssociationsBarChartComponent] }).compileComponents();
    fixture = TestBed.createComponent(AssociationsBarChartComponent);
    component = fixture.componentInstance;
    component.exportName = 'hypertension-diseases-by-inheritance';
    component.data = [
      { label: 'AD', count: 3 },
      { label: 'AR', count: 2 },
      { label: 'Not specified', count: 1 },
    ];
    fixture.detectChanges();
  });

  it('draws horizontal bars for the labels and counts', () => {
    const { config } = mockCreated[0];
    expect(config.type).toBe('bar');
    expect(config.options.indexAxis).toBe('y');
    expect(config.data.labels).toEqual(['AD', 'AR', 'Not specified']);
    expect(config.data.datasets[0].data).toEqual([3, 2, 1]);
    expect(config.data.datasets[1].data).toEqual([3, 3, 3]);
  });

  it('pins the x scale to the largest count', () => {
    expect(mockCreated[0].config.options.scales.x.max).toBe(3);
  });

  it('hides the legend and gridlines', () => {
    const { options } = mockCreated[0].config;
    expect(options.plugins.legend.display).toBe(false);
    expect(options.scales.x.grid.display).toBe(false);
    expect(options.scales.y.grid.display).toBe(false);
  });

  it('sizes the canvas wrapper at 2.5rem per bar', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="chart-canvas"]').style.height).toBe('7.5rem');
  });

  it('updates the chart when the data changes', () => {
    component.data = [{ label: 'AD', count: 5 }];
    component.ngOnChanges();
    expect(mockCreated[0].data.labels).toEqual(['AD']);
    expect(mockCreated[0].data.datasets[0].data).toEqual([5]);
    expect(mockCreated[0].options.scales.x.max).toBe(5);
    expect(mockCreated[0].update).toHaveBeenCalled();
  });

  it('destroys the chart with the component', () => {
    fixture.destroy();
    expect(mockCreated[0].destroy).toHaveBeenCalled();
  });

  it('emits the label of the clicked bar', () => {
    const emitted: string[] = [];
    component.barSelect.subscribe((label) => emitted.push(label));
    mockCreated[0].config.options.onClick({}, [{ index: 1 }]);
    expect(emitted).toEqual(['AR']);
  });

  it('ignores a click that hits no bar', () => {
    const emitted: string[] = [];
    component.barSelect.subscribe((label) => emitted.push(label));
    mockCreated[0].config.options.onClick({}, []);
    expect(emitted).toEqual([]);
  });

  it('sets the pointer cursor while hovering a bar', () => {
    const chart = { canvas: document.createElement('canvas') };
    const { onHover } = mockCreated[0].config.options;
    onHover({}, [{ index: 0 }], chart);
    expect(chart.canvas.style.cursor).toBe('pointer');
    onHover({}, [], chart);
    expect(chart.canvas.style.cursor).toBe('');
  });

  it('draws the count labels in the chart default font', () => {
    const ctx = {
      save: jest.fn(),
      restore: jest.fn(),
      fillText: jest.fn(),
      font: '',
      fillStyle: '',
      textAlign: '',
      textBaseline: '',
    };
    const chart = {
      ctx,
      chartArea: { right: 100 },
      getDatasetMeta: () => ({ data: [{ y: 10 }, { y: 20 }, { y: 30 }] }),
    };
    mockCreated[0].config.plugins[0].afterDatasetsDraw(chart);
    expect(ctx.font).toBe('12px Helvetica');
    expect(ctx.fillText).toHaveBeenCalledTimes(3);
  });

  describe('accessibility', () => {
    it('labels the canvas as an image describing the group count', () => {
      const canvas: HTMLCanvasElement = fixture.nativeElement.querySelector('canvas');
      expect(canvas.getAttribute('role')).toBe('img');
      expect(canvas.getAttribute('aria-label')).toBe('Bar chart of 3 groups');
    });

    it('hides the toolbar icons from assistive technology', () => {
      const icons: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('button i'));
      expect(icons.length).toBeGreaterThan(0);
      icons.forEach((icon) => expect(icon.getAttribute('aria-hidden')).toBe('true'));
    });
  });

  describe('toCsv', () => {
    it('quotes labels containing commas or quotes', () => {
      component.data = [{ label: 'A, "b"', count: 2 }];
      expect(component.toCsv()).toBe('label,count\n"A, ""b""",2');
    });

    it('writes one line per entry', () => {
      expect(component.toCsv()).toBe('label,count\nAD,3\nAR,2\nNot specified,1');
    });
  });

  describe('downloads', () => {
    let anchor: HTMLAnchorElement;

    beforeEach(() => {
      anchor = document.createElement('a');
      anchor.click = jest.fn();
      jest.spyOn(document, 'createElement').mockReturnValue(anchor);
      URL.createObjectURL = jest.fn(() => 'blob:csv');
      URL.revokeObjectURL = jest.fn();
    });

    afterEach(() => jest.restoreAllMocks());

    it('downloads the PNG from the chart', () => {
      component.downloadPng();
      expect(mockCreated[0].toBase64Image).toHaveBeenCalled();
      expect(anchor.href).toContain('data:image/png;base64,AAAA');
      expect(anchor.download).toBe('hypertension-diseases-by-inheritance.png');
      expect(anchor.click).toHaveBeenCalled();
    });

    it('downloads the CSV', () => {
      component.downloadCsv();
      expect(anchor.download).toBe('hypertension-diseases-by-inheritance.csv');
      expect(anchor.click).toHaveBeenCalled();
    });
  });

  describe('fullscreen button', () => {
    function render(fullscreenEnabled: boolean): HTMLElement {
      Object.defineProperty(document, 'fullscreenEnabled', { value: fullscreenEnabled, configurable: true });
      const rendered = TestBed.createComponent(AssociationsBarChartComponent);
      rendered.detectChanges();
      return rendered.nativeElement;
    }

    afterEach(() => Object.defineProperty(document, 'fullscreenEnabled', { value: undefined, configurable: true }));

    it('is absent when the document cannot enter fullscreen', () => {
      expect(render(false).querySelector('[aria-label="Toggle fullscreen"]')).toBeNull();
    });

    it('is present when the document can enter fullscreen', () => {
      expect(render(true).querySelector('[aria-label="Toggle fullscreen"]')).not.toBeNull();
    });
  });

  describe('toggleFullscreen', () => {
    it('handles a rejected fullscreen request', () => {
      const request = { catch: jest.fn() };
      const host: HTMLElement = fixture.nativeElement;
      host.requestFullscreen = jest.fn().mockReturnValue(request);
      component.toggleFullscreen();
      expect(request.catch).toHaveBeenCalled();
    });

    it('enters fullscreen on the host element', () => {
      const host: HTMLElement = fixture.nativeElement;
      host.requestFullscreen = jest.fn().mockResolvedValue(undefined);
      component.toggleFullscreen();
      expect(host.requestFullscreen).toHaveBeenCalled();
    });

    it('leaves fullscreen when the host is already fullscreen', () => {
      const host: HTMLElement = fixture.nativeElement;
      Object.defineProperty(document, 'fullscreenElement', { value: host, configurable: true });
      document.exitFullscreen = jest.fn().mockResolvedValue(undefined);
      component.toggleFullscreen();
      expect(document.exitFullscreen).toHaveBeenCalled();
      Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    });
  });
});
