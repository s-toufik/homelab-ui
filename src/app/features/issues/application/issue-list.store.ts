import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { IssueReport, ReportStatus } from '../domain/report';
import { IssueRepository } from '../infrastructure/api/issue.repository';

@Injectable({ providedIn: 'root' })
export class IssueListStore {
  private readonly repo = inject(IssueRepository);

  readonly reports = signal<IssueReport[]>([]);
  readonly screenshots = signal<ReadonlyMap<string, string>>(new Map());
  readonly state = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  readonly error = signal<string | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.releaseScreenshots());
  }

  async load(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      const reports = await this.repo.list();
      this.reports.set(reports);
      this.state.set('loaded');
      await this.loadScreenshots(reports);
    } catch (error) {
      this.state.set('error');
      this.error.set(error instanceof Error ? error.message : 'Could not load the reports.');
    }
  }

  async setStatus(id: string, status: ReportStatus): Promise<void> {
    const previous = this.reports();
    this.reports.set(previous.map((r) => (r.id === id ? { ...r, status } : r)));
    try {
      await this.repo.updateStatus(id, status);
    } catch (error) {
      this.reports.set(previous);
      this.error.set(error instanceof Error ? error.message : 'Could not update the status.');
    }
  }

  private async loadScreenshots(reports: readonly IssueReport[]): Promise<void> {
    const pictured = reports.filter((report) => report.hasScreenshot);
    const loaded = await Promise.allSettled(pictured.map((r) => this.repo.screenshot(r.id)));
    this.releaseScreenshots();
    const urls = new Map<string, string>();
    loaded.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        urls.set(pictured[index].id, URL.createObjectURL(result.value));
      }
    });
    this.screenshots.set(urls);
  }

  private releaseScreenshots(): void {
    this.screenshots().forEach((url) => URL.revokeObjectURL(url));
    this.screenshots.set(new Map());
  }
}
