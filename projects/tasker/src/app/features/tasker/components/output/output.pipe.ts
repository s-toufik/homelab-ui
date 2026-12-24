import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({ name: 'output' })
export class OutputPipe implements PipeTransform {
  transform(output: unknown): string {
    if (output === undefined || output === null) return '';
    if (typeof output === 'string') return output;
    try {
      return JSON.stringify(output, null, 2);
    } catch {
      return String(output);
    }
  }
}
