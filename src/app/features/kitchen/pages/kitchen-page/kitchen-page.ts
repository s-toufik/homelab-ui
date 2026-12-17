import { DecimalPipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageChromeStore } from '@shell/application/page-chrome.store';
import { ScrollLockDirective } from '@shared/ui/scroll-lock/scroll-lock.directive';
import { RecipeEditorStore } from '../../application/recipe-editor.store';
import { KitchenToastStore } from '../../application/kitchen-toast.store';
import { IngredientList } from '../../components/ingredient-list/ingredient-list';
import { MethodSteps } from '../../components/method-steps/method-steps';
import { NutritionPanel } from '../../components/nutrition-panel/nutrition-panel';
import { RecipeOverview } from '../../components/recipe-overview/recipe-overview';
import { RecipePicker } from '../../components/recipe-picker/recipe-picker';
import { TastingNotes } from '../../components/tasting-notes/tasting-notes';
import { VersionHistory } from '../../components/version-history/version-history';
import { activeSection } from '../../domain/section-spy';

const PHONE_QUERY = '(max-width: 767px)';

const JUMP_SETTLE_MS = 150;
const SECTION_GAP_PX = 12;

const SECTIONS = [
  { id: 'sec-overview', label: 'Overview' },
  { id: 'sec-ingredients', label: 'Ingredients' },
  { id: 'sec-method', label: 'Method' },
  { id: 'sec-nutrition', label: 'Macros' },
] as const;

@Component({
  selector: 'app-kitchen-page',
  imports: [
    DecimalPipe,
    RouterLink,
    ScrollLockDirective,
    RecipePicker,
    VersionHistory,
    RecipeOverview,
    IngredientList,
    NutritionPanel,
    MethodSteps,
    TastingNotes,
  ],
  templateUrl: './kitchen-page.html',
  styleUrls: ['./kitchen-page.scss', '../../kitchen-theme.scss'],
  host: {
    '[style.--kitchen-dock-height.px]': 'dockHeight() || null',
    '[style.--kitchen-scroll-offset.px]': 'scrollOffset()',
    '(document:keydown.escape)': 'closeActions()',
  },
})
export class KitchenPage implements AfterViewInit {
  protected readonly store = inject(RecipeEditorStore);
  protected readonly toast = inject(KitchenToastStore);
  private readonly chrome = inject(PageChromeStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly sections = SECTIONS;
  protected readonly activeSection = signal<string>(SECTIONS[0].id);
  protected readonly dockHeight = signal(0);
  protected readonly scrollOffset = signal(128);
  protected readonly actionsOpen = signal(false);
  protected readonly menuAnchor = signal({ top: 0, right: 0 });

  private readonly header = viewChild<ElementRef<HTMLElement>>('header');
  private readonly actions = viewChild<ElementRef<HTMLElement>>('actions');
  private readonly sheet = viewChild<ElementRef<HTMLElement>>('sheet');
  private jumpingTo: string | null = null;
  private settleTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  constructor() {
    const recipeId = this.query().get('recipe');
    if (recipeId) void this.store.load(recipeId);

    effect(() => this.sheet()?.nativeElement.focus());
    this.destroyRef.onDestroy(() => this.chrome.bottomInset.set(0));
  }

  ngAfterViewInit(): void {
    const actions = this.actions()?.nativeElement;
    const header = this.header()?.nativeElement;
    const phone = globalThis.matchMedia?.(PHONE_QUERY);
    const measure = () => {
      const height = actions && phone?.matches ? actions.getBoundingClientRect().height : 0;
      this.dockHeight.set(height);
      this.chrome.bottomInset.set(height);
      if (header) {
        const stuckAt = parseFloat(getComputedStyle(header).top) || 0;
        this.scrollOffset.set(Math.round(stuckAt + header.offsetHeight + SECTION_GAP_PX));
      }
    };
    const observer = new ResizeObserver(measure);
    if (actions) observer.observe(actions);
    if (header) observer.observe(header);
    phone?.addEventListener('change', measure);

    let frame = 0;
    const onScroll = () => {
      if (this.jumpingTo) {
        this.settleJumpSoon();
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.spySection());
    };
    const host = this.host.nativeElement;
    host.addEventListener('scroll', onScroll, { passive: true });
    globalThis.addEventListener('scroll', onScroll, { passive: true });
    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      phone?.removeEventListener('change', measure);
      cancelAnimationFrame(frame);
      clearTimeout(this.settleTimer);
      host.removeEventListener('scroll', onScroll);
      globalThis.removeEventListener('scroll', onScroll);
    });
  }

  protected scrollTo(id: string): void {
    this.activeSection.set(id);
    this.jumpingTo = id;
    this.settleJumpSoon(4 * JUMP_SETTLE_MS);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private settleJumpSoon(delay = JUMP_SETTLE_MS): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => (this.jumpingTo = null), delay);
  }

  protected openActions(event: MouseEvent): void {
    const button = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.menuAnchor.set({ top: button.bottom + 8, right: globalThis.innerWidth - button.right });
    this.actionsOpen.set(true);
  }

  protected closeActions(): void {
    this.actionsOpen.set(false);
  }

  protected async copySheet(): Promise<void> {
    this.closeActions();
    const draft = this.store.displayedDraft();
    const perPortion = this.store.displayedNutritionPerPortion();
    const lines = [
      `${(draft.title || 'Untitled recipe').toUpperCase()} (${draft.course})`,
      `Portions: ${draft.portions} | Prep: ${draft.prepTimeMinutes}m | Cook: ${draft.cookTimeMinutes}m`,
      `Per portion: ${Math.round(perPortion.kcal)} kcal (P: ${perPortion.proteinG.toFixed(1)}g | C: ${perPortion.carbG.toFixed(1)}g | F: ${perPortion.fatG.toFixed(1)}g)`,
      '',
      'INGREDIENTS:',
      ...draft.ingredients.map((line) => `• ${line.quantity}${line.unit} ${line.name}`),
      '',
      'METHOD:',
      ...draft.steps.map(
        (step, index) =>
          `${index + 1}. ${step.text}${step.tags.length ? ` [${step.tags.join(', ')}]` : ''}`,
      ),
      '',
      `NOTES: ${draft.notes || 'None'}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      this.toast.show('Copied recipe sheet to clipboard');
    } catch {
      this.toast.show('Copy was blocked by the browser');
    }
  }

  protected startNew(): void {
    this.closeActions();
    this.store.newRecipe();
    this.toast.show('New blank recipe ready');
  }

  private spySection(): void {
    const positions = SECTIONS.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [{ id, top: element.getBoundingClientRect().top }] : [];
    });
    const id = activeSection(positions, this.scrollOffset() + 4, this.atEnd());
    if (id) this.activeSection.set(id);
  }

  private atEnd(): boolean {
    const host = this.host.nativeElement;
    if (host.scrollHeight > host.clientHeight + 1) {
      return host.scrollTop + host.clientHeight >= host.scrollHeight - 2;
    }
    const root = document.documentElement;
    return globalThis.innerHeight + globalThis.scrollY >= root.scrollHeight - 2;
  }
}
