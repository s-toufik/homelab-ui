import { TestBed } from '@angular/core/testing';
import { LAYOUT_STORAGE, LayoutStore, PAGE_PANEL_KEY, SIDEBAR_KEY } from './layout.store';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const items = new Map(Object.entries(initial));
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

function store(storage: Storage): LayoutStore {
  TestBed.configureTestingModule({ providers: [{ provide: LAYOUT_STORAGE, useValue: storage }] });
  return TestBed.inject(LayoutStore);
}

describe('LayoutStore', () => {
  it('folds the sidebar and pins the page panel, and remembers both', () => {
    const storage = memoryStorage();
    const ui = store(storage);
    expect([ui.sidebarCollapsed(), ui.panelPinned()]).toEqual([false, false]);

    ui.toggleSidebar();
    ui.togglePanel();

    expect([ui.sidebarCollapsed(), ui.panelPinned()]).toEqual([true, true]);
    expect(storage.getItem(`${SIDEBAR_KEY}.pinned`)).toBe('false');
    expect(storage.getItem(`${PAGE_PANEL_KEY}.pinned`)).toBe('true');

    ui.closePanel();
    expect(ui.panelPinned()).toBe(false);
  });
});
