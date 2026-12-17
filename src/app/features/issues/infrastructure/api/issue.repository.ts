import { Injectable, inject } from '@angular/core';
import { HomelabApi } from '@shared/infrastructure/homelab-api';
import { PORTAL_PATH } from '@shared/infrastructure/portal-path';
import type { IssueReport, NewReport, ReportStatus } from '../../domain/report';

export const ISSUES_URL = `${PORTAL_PATH}/v1/issues`;

interface IssueBody {
  readonly id: string;
  readonly reporter: string;
  readonly title: string;
  readonly description: string;
  readonly page_path: string;
  readonly user_agent: string;
  readonly has_screenshot: boolean;
  readonly status: ReportStatus;
  readonly created_at: string;
}

function toReport(body: IssueBody): IssueReport {
  return {
    id: body.id,
    reporter: body.reporter,
    title: body.title,
    description: body.description,
    pagePath: body.page_path,
    userAgent: body.user_agent,
    hasScreenshot: body.has_screenshot,
    status: body.status,
    createdAt: body.created_at,
  };
}

function issueUrl(id: string, path = ''): string {
  return `${ISSUES_URL}/${encodeURIComponent(id)}${path}`;
}

@Injectable({ providedIn: 'root' })
export class IssueRepository {
  private readonly api = inject(HomelabApi);

  async create(report: NewReport): Promise<void> {
    const form = new FormData();
    form.set('title', report.title);
    form.set('description', report.description);
    form.set('page_path', report.pagePath);
    form.set('user_agent', report.userAgent);
    if (report.screenshot) form.set('screenshot', report.screenshot, 'screenshot.jpg');
    await this.api.send(ISSUES_URL, { method: 'POST', body: form });
  }

  async list(): Promise<IssueReport[]> {
    const body = await this.api.json<{ issues: IssueBody[] }>(ISSUES_URL);
    return body.issues.map(toReport);
  }

  async screenshot(id: string): Promise<Blob> {
    return (await this.api.send(issueUrl(id, '/screenshot'), { accept: 'image/*' })).blob();
  }

  async updateStatus(id: string, status: ReportStatus): Promise<void> {
    await this.api.send(issueUrl(id), { method: 'PATCH', body: { status } });
  }
}
