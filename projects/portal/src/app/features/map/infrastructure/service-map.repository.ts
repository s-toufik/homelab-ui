import { Injectable } from '@angular/core';
import { parseServiceMap, type ServiceMap } from '../domain/service-map';

export const SERVICE_MAP_PATH = '/map.json';

@Injectable({ providedIn: 'root' })
export class ServiceMapRepository {
  async read(): Promise<ServiceMap> {
    const response = await fetch(SERVICE_MAP_PATH, { cache: 'no-store' });
    if (!response.ok) throw new Error(`The map could not be read: ${response.status}`);
    return parseServiceMap(await response.json());
  }
}
