import { Component, input } from '@angular/core';

/**
 * «Findet statt» – mit den drei Strahlen aus dem spontis-Logo.
 * Das ist das eine auffällige Element der App; es erscheint nur, wenn genug Leute dabei sind.
 */
@Component({
  selector: 'app-happening-badge',
  template: `
    <span class="badge" [class.large]="size() === 'large'">
      <svg class="rays" viewBox="0 0 24 14" aria-hidden="true">
        <path d="M5 4 L8 8 M12 2 L12 7.5 M19 4 L16 8" />
      </svg>
      Findet statt
    </span>
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 10px 3px 7px;
      border-radius: 999px;
      background: var(--sp-spark);
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }
    .rays { width: 18px; height: 11px; }
    .rays path { fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; }
    .large { padding: 6px 14px 6px 10px; font-size: 15px; gap: 7px; }
    .large .rays { width: 24px; height: 14px; }
  `,
})
export class HappeningBadgeComponent {
  readonly size = input<'small' | 'large'>('small');
}
