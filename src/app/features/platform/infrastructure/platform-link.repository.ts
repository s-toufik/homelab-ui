import { Injectable } from '@angular/core';
import { parsePlatformLinks, type PlatformLink } from '../domain/platform-link';

export const PLATFORM_LINKS_PATH = '/platform.json';

@Injectable({ providedIn: 'root' })
export class PlatformLinkRepository {
  async list(): Promise<PlatformLink[]> {
    const response = await fetch(PLATFORM_LINKS_PATH, { cache: 'no-store' });
    if (!response.ok) throw new Error(`The platform links could not be read: ${response.status}`);
    return parsePlatformLinks(await response.json());
  }
}
