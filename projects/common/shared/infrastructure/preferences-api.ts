import { Injectable, inject } from '@angular/core';
import type { PersonPreferences, PreferencesChange } from '@shared/domain/person-preferences';
import { HomelabApi } from './homelab-api';
import { PORTAL_PATH } from './portal-path';

export const PREFERENCES_URL = `${PORTAL_PATH}/v1/me/preferences`;
const READ_TIMEOUT_MS = 3000;

interface PreferencesBody {
  readonly theme: string | null;
  readonly center_style: string | null;
}

const FIELDS: Readonly<Record<keyof PersonPreferences, keyof PreferencesBody>> = {
  theme: 'theme',
  centerStyle: 'center_style',
};

@Injectable({ providedIn: 'root' })
export class PreferencesApi {
  private readonly api = inject(HomelabApi);

  async read(): Promise<PersonPreferences> {
    return toPreferences(
      await this.api.json<PreferencesBody>(PREFERENCES_URL, { timeoutMs: READ_TIMEOUT_MS }),
    );
  }

  async change(change: PreferencesChange): Promise<void> {
    const body = Object.fromEntries(
      Object.entries(change).map(([name, value]) => [
        FIELDS[name as keyof PersonPreferences],
        value,
      ]),
    );
    await this.api.send(PREFERENCES_URL, { method: 'PATCH', body });
  }
}

function toPreferences(body: PreferencesBody): PersonPreferences {
  return {
    theme: body.theme,
    centerStyle: body.center_style,
  };
}
