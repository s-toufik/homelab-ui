export const SETTINGS_TABS = ['general', 'appearance', 'about'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
