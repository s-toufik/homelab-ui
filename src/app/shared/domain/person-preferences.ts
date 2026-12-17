export interface PersonPreferences {
  readonly theme: string | null;
  readonly cast: string | null;
  readonly centerStyle: string | null;
  readonly assistantAgent: string | null;
  readonly assistantModel: string | null;
  readonly autoApprove: boolean;
}

export type PreferencesChange = Partial<PersonPreferences>;

export const NO_PREFERENCES: PersonPreferences = {
  theme: null,
  cast: null,
  centerStyle: null,
  assistantAgent: null,
  assistantModel: null,
  autoApprove: false,
};

export function changedFields(
  current: PersonPreferences,
  change: PreferencesChange,
): PreferencesChange {
  return Object.fromEntries(
    Object.entries(change).filter(
      ([name, value]) => value !== undefined && current[name as keyof PersonPreferences] !== value,
    ),
  );
}

export function withChange(
  current: PersonPreferences,
  change: PreferencesChange,
): PersonPreferences {
  return { ...current, ...changedFields(current, change) };
}

export function preferencesOf(value: unknown): PersonPreferences {
  const saved = (value ?? {}) as Record<string, unknown>;
  const text = (field: unknown): string | null => (typeof field === 'string' ? field : null);
  return {
    theme: text(saved['theme']),
    cast: text(saved['cast']),
    centerStyle: text(saved['centerStyle']),
    assistantAgent: text(saved['assistantAgent']),
    assistantModel: text(saved['assistantModel']),
    autoApprove: saved['autoApprove'] === true,
  };
}
