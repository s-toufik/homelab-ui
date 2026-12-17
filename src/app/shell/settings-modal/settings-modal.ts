import { Component, HostListener, computed, inject } from '@angular/core';
import { ScrollLockDirective } from '@shared/ui/scroll-lock/scroll-lock.directive';
import { FeatureStatusStore } from '../application/feature-status.store';
import { SettingsModalStore } from '../application/settings-modal.store';
import { SETTINGS_TABS, type SettingsTab } from '../domain/settings-tab';
import { Appearance } from '../appearance/appearance';

const TAB_LABELS: Readonly<Record<SettingsTab, string>> = {
  general: 'General',
  appearance: 'Appearance',
  about: 'About',
};

@Component({
  selector: 'app-settings-modal',
  imports: [Appearance, ScrollLockDirective],
  templateUrl: './settings-modal.html',
  styleUrl: './settings-modal.scss',
})
export class SettingsModal {
  protected readonly store = inject(SettingsModalStore);
  private readonly status = inject(FeatureStatusStore);

  protected readonly tabs = SETTINGS_TABS;
  protected readonly tabLabels = TAB_LABELS;

  protected readonly summary = computed(() => {
    const summary = this.status.summary();
    return summary ? `${summary.online} of ${summary.total} reachable` : 'Checking…';
  });

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.store.isOpen()) this.store.close();
  }

  selectTab(tab: SettingsTab): void {
    this.store.activeTab.set(tab);
  }

  refreshStatus(): void {
    void this.status.refresh();
  }
}
