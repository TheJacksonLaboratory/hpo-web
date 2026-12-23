import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Plugin, Tooltip } from 'chart.js';
import { GroupSummaryEntry } from '../../../pages/entity/association-grouping';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

/** Right-edge space in pixels reserved for the count labels. */
const COUNT_GUTTER_PX = 40;

/**
 * Horizontal bar chart of association counts per group.
 *
 * Each row shows its label, a grey track, a navy bar and the count at the right
 * edge. The chart offers PNG and CSV downloads and a fullscreen toggle, and
 * emits the label of a clicked bar.
 */
@Component({
  selector: 'app-associations-bar-chart',
  standalone: true,
  templateUrl: './associations-bar-chart.component.html',
  host: { class: 'block rounded border border-content-border bg-content' },
})
export class AssociationsBarChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** Bar height in rem. */
  readonly ROW_HEIGHT_REM = 2.5;

  /** One bar per entry, in display order. */
  @Input() data: GroupSummaryEntry[] = [];

  /** File name stem of the PNG and CSV downloads, without extension. */
  @Input() exportName = 'associations';

  /** Emits the label of the clicked bar. */
  @Output() barSelect = new EventEmitter<string>();

  @ViewChild('canvas', { static: true }) private canvas: ElementRef<HTMLCanvasElement>;

  /** Whether the document can enter fullscreen; the fullscreen button is rendered only when true. */
  readonly fullscreenEnabled = document.fullscreenEnabled;

  private chart?: Chart;

  constructor(private host: ElementRef<HTMLElement>) {}

  /** Creates the chart once the canvas exists. */
  ngAfterViewInit(): void {
    this.chart = new Chart(this.canvas.nativeElement, this.buildConfig());
  }

  /** Redraws the chart with the current `data`. */
  ngOnChanges(): void {
    if (!this.chart) {
      return;
    }
    this.chart.data.labels = this.data.map((entry) => entry.label);
    this.chart.data.datasets[0].data = this.data.map((entry) => entry.count);
    this.chart.data.datasets[1].data = this.trackValues();
    this.chart.options.scales.x.max = this.maxCount();
    this.chart.update();
  }

  /** Destroys the chart. */
  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  /**
   * Serialises the data as CSV.
   *
   * @returns A `label,count` header followed by one line per entry. A label
   * containing a comma or a quote is wrapped in quotes, with quotes doubled.
   */
  toCsv(): string {
    const lines = this.data.map((entry) => `${this.csvCell(entry.label)},${entry.count}`);
    return ['label,count', ...lines].join('\n');
  }

  /** Downloads the chart as `<exportName>.png`. */
  downloadPng(): void {
    this.download(this.chart.toBase64Image(), `${this.exportName}.png`);
  }

  /** Downloads the data as `<exportName>.csv`. */
  downloadCsv(): void {
    const url = URL.createObjectURL(new Blob([this.toCsv()], { type: 'text/csv;charset=utf-8' }));
    this.download(url, `${this.exportName}.csv`);
    URL.revokeObjectURL(url);
  }

  /** Enters fullscreen on the host element, or leaves it when the host is already fullscreen. */
  toggleFullscreen(): void {
    const element = this.host.nativeElement;
    if (document.fullscreenElement === element) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      element.requestFullscreen().catch(() => undefined);
    }
  }

  private maxCount(): number {
    return Math.max(0, ...this.data.map((entry) => entry.count));
  }

  private trackValues(): number[] {
    const max = this.maxCount();
    return this.data.map(() => max);
  }

  private csvCell(value: string): string {
    return /[",]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }

  private download(href: string, filename: string): void {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = filename;
    anchor.click();
  }

  private buildConfig() {
    const style = getComputedStyle(this.host.nativeElement);
    const barColor = style.getPropertyValue('--p-navy-800').trim();
    const trackColor = style.getPropertyValue('--p-grey-100').trim();

    const countLabels: Plugin<'bar'> = {
      id: 'countLabels',
      afterDatasetsDraw: (chart) => {
        const { ctx, chartArea } = chart;
        ctx.save();
        ctx.fillStyle = barColor;
        ctx.font = `${Chart.defaults.font.size}px ${Chart.defaults.font.family}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        chart.getDatasetMeta(0).data.forEach((bar, index) => {
          ctx.fillText(String(this.data[index].count), chartArea.right + 8, bar.y);
        });
        ctx.restore();
      },
    };

    return {
      type: 'bar' as const,
      data: {
        labels: this.data.map((entry) => entry.label),
        datasets: [
          {
            data: this.data.map((entry) => entry.count),
            backgroundColor: barColor,
            grouped: false,
            order: 1,
          },
          {
            data: this.trackValues(),
            backgroundColor: trackColor,
            grouped: false,
            order: 2,
          },
        ],
      },
      options: {
        indexAxis: 'y' as const,
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: COUNT_GUTTER_PX } },
        interaction: { mode: 'index' as const, axis: 'y' as const, intersect: false },
        onHover: (_event: unknown, elements: unknown[], chart: Chart) => {
          chart.canvas.style.cursor = elements.length ? 'pointer' : '';
        },
        onClick: (_event: unknown, elements: { index: number }[]) => {
          if (elements.length) {
            this.barSelect.emit(this.data[elements[0].index].label);
          }
        },
        scales: {
          x: { display: false, min: 0, max: this.maxCount(), grid: { display: false } },
          y: { grid: { display: false }, border: { display: false }, ticks: { color: barColor } },
        },
        plugins: {
          legend: { display: false },
          tooltip: { filter: (item: { datasetIndex: number }) => item.datasetIndex === 0 },
        },
      },
      plugins: [countLabels],
    };
  }
}
