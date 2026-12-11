import { Pipe, type PipeTransform } from '@angular/core';

const FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const NONE = '—';

@Pipe({ name: 'moment' })
export class MomentPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return NONE;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? NONE : FORMAT.format(date);
  }
}
