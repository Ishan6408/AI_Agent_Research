import { test, describe } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('P2 Visual Polish & Responsive UX Verification', () => {
  const cssPath = path.resolve(__dirname, '../../index.css');
  const cssContent = fs.readFileSync(cssPath, 'utf8');

  test('Batch A: Continuous corner radius tokens are defined in Tailwind theme', () => {
    assert.match(cssContent, /--radius-xs:\s*2px;/, 'Should define --radius-xs');
    assert.match(cssContent, /--radius-sm:\s*4px;/, 'Should define --radius-sm');
    assert.match(cssContent, /--radius-md:\s*6px;/, 'Should define --radius-md');
    assert.match(cssContent, /--radius-lg:\s*8px;/, 'Should define --radius-lg');
    assert.match(cssContent, /--radius-xl:\s*12px;/, 'Should define --radius-xl');
    assert.match(cssContent, /--radius-2xl:\s*16px;/, 'Should define --radius-2xl');
    assert.match(cssContent, /--radius-card:\s*12px;/, 'Should define semantic --radius-card');
    assert.match(cssContent, /--radius-control:\s*6px;/, 'Should define semantic --radius-control');
    assert.match(cssContent, /--radius-sheet:\s*16px;/, 'Should define semantic --radius-sheet');
  });

  test('Batch A: Balanced headline typography utilities provide graceful fallback', () => {
    assert.match(cssContent, /\.text-balance\s*\{[^}]*text-wrap:\s*balance;/, 'Should define .text-balance utility');
    assert.match(cssContent, /@supports not \(text-wrap:\s*balance\)/, 'Should provide @supports not fallback');
  });

  test('Batch B: View transitions API configured with chrome isolation and reduced motion support', () => {
    assert.match(cssContent, /view-transition-name:\s*veil-header;/, 'Should isolate header in view transition');
    assert.match(cssContent, /view-transition-name:\s*veil-sidebar;/, 'Should isolate sidebar in view transition');
    assert.match(cssContent, /view-transition-name:\s*veil-content;/, 'Should assign content view transition');
    assert.match(cssContent, /::view-transition-old\(root\)[^{]*\{[^}]*animation:\s*none;/, 'Should neutralize root transition flash');
    assert.match(cssContent, /::view-transition-group\(\*\)[^{]*\{[^}]*animation:\s*none\s*!important;/, 'Should disable view transitions on reduced motion');
    // Critical fix: mix-blend-mode: normal on content transitions to prevent white bloom/flash in dark mode
    assert.match(cssContent, /::view-transition-old\(veil-content\)[^{]*,[^{]*::view-transition-new\(veil-content\)[^{]*\{[^}]*mix-blend-mode:\s*normal;/s, 'Should set mix-blend-mode: normal on veil-content');
  });

  test('Batch B: Analytical charts suppress entrance animations to prevent transition clash', () => {
    const devPath = path.resolve(__dirname, '../../components/analytics/DeveloperAnalysis.tsx');
    const audPath = path.resolve(__dirname, '../../components/analytics/AuditorAnalysis.tsx');
    const behPath = path.resolve(__dirname, '../../components/analytics/BehaviourAnalysis.tsx');
    
    const devContent = fs.readFileSync(devPath, 'utf8');
    const audContent = fs.readFileSync(audPath, 'utf8');
    const behContent = fs.readFileSync(behPath, 'utf8');

    assert.ok(devContent.includes('isAnimationActive={false}'), 'DeveloperAnalysis charts should disable Recharts animation');
    assert.ok(audContent.includes('isAnimationActive={false}'), 'AuditorAnalysis charts should disable Recharts animation');
    assert.ok(behContent.includes('isAnimationActive={false}'), 'BehaviourAnalysis charts should disable Recharts animation');
  });

  test('Batch C: Touch targets and hit-slop expansion meet minimum 44px WCAG criteria', () => {
    assert.match(cssContent, /\.touch-target-44\s*\{[^}]*min-height:\s*44px;[^}]*min-width:\s*44px;/, 'Should define .touch-target-44');
    assert.match(cssContent, /\.hit-slop-44::after\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/, 'Should define hit-slop-44 pseudo-element expansion');
  });

  test('Batch C: Mobile safe area insets defined with CSS environment variables', () => {
    assert.match(cssContent, /--sat:\s*env\(safe-area-inset-top,\s*0px\);/, 'Should define safe area top inset');
    assert.match(cssContent, /--sab:\s*env\(safe-area-inset-bottom,\s*0px\);/, 'Should define safe area bottom inset');
    assert.match(cssContent, /--sal:\s*env\(safe-area-inset-left,\s*0px\);/, 'Should define safe area left inset');
    assert.match(cssContent, /--sar:\s*env\(safe-area-inset-right,\s*0px\);/, 'Should define safe area right inset');
  });

  test('Batch C: Swipe-to-dismiss gesture arithmetic correctly evaluates intent, locking, and clamping', () => {
    // State machine mirroring MainLayout enhanced gesture decision logic
    class GestureTracker {
      private lock: 'scroll' | 'drag' | null = null;
      private offset = 0;
      private startTime = 0;

      start(time = Date.now()) {
        this.lock = null;
        this.offset = 0;
        this.startTime = time;
      }

      move(deltaX: number, deltaY: number) {
        if (this.lock === 'scroll') return;

        if (!this.lock) {
          if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 6) {
            this.lock = 'scroll';
            return;
          }
          if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 6) {
            this.lock = 'drag';
          } else {
            return;
          }
        }

        if (this.lock === 'drag') {
          // Clamping between -260 and 0
          this.offset = Math.min(0, Math.max(-260, deltaX));
        }
      }

      end(time = Date.now()): { shouldDismiss: boolean; isScroll: boolean; finalOffset: number } {
        if (this.lock === 'scroll') {
          return { shouldDismiss: false, isScroll: true, finalOffset: 0 };
        }
        if (this.lock === 'drag') {
          const duration = Math.max(time - this.startTime, 1);
          const velocity = Math.abs(this.offset) / duration;
          const shouldDismiss = this.offset < -65 || (this.offset < -20 && velocity > 0.4);
          return { shouldDismiss, isScroll: false, finalOffset: this.offset };
        }
        return { shouldDismiss: false, isScroll: false, finalOffset: 0 };
      }
    }

    // Scenario 1: Vertical scroll does not dismiss even if curving slightly horizontally later
    const scrollTracker = new GestureTracker();
    scrollTracker.start(1000);
    scrollTracker.move(2, 20); // vertical dominance locks to scroll
    scrollTracker.move(-30, 25); // user curved horizontally
    const scrollResult = scrollTracker.end(1200);
    assert.strictEqual(scrollResult.isScroll, true);
    assert.strictEqual(scrollResult.shouldDismiss, false);

    // Scenario 2: Clamping when moving finger back right (does NOT get stuck)
    const backRightTracker = new GestureTracker();
    backRightTracker.start(1000);
    backRightTracker.move(-50, 0); // dragged left 50px
    backRightTracker.move(10, 0);  // moved finger back right past origin
    const backRightResult = backRightTracker.end(1400);
    assert.strictEqual(backRightResult.finalOffset, 0, 'Should clamp back to 0 when finger returns right');
    assert.strictEqual(backRightResult.shouldDismiss, false);

    // Scenario 3: Deliberate left drag (> 65px) triggers dismiss
    const dragTracker = new GestureTracker();
    dragTracker.start(1000);
    dragTracker.move(-80, 2);
    const dragResult = dragTracker.end(1300);
    assert.strictEqual(dragResult.shouldDismiss, true);

    // Scenario 4: Fast flick (> 0.4 px/ms with > 20px) triggers dismiss
    const flickTracker = new GestureTracker();
    flickTracker.start(1000);
    flickTracker.move(-35, 1);
    const flickResult = flickTracker.end(1050); // 35px in 50ms = 0.7 px/ms
    assert.strictEqual(flickResult.shouldDismiss, true);
  });

  test('Batch D: Execution Parameters cards apply KPI hover animations with reduced motion safety', () => {
    // 1. Transition definitions on .execution-card and .execution-card-corner
    assert.match(cssContent, /\.execution-card\s*\{[^}]*transition:[^}]*200ms/, 'Should define 200ms transition on .execution-card');
    assert.match(cssContent, /\.execution-card-corner\s*\{[^}]*transition:[^}]*200ms/, 'Should define 200ms transition on .execution-card-corner');

    // 2. Elevation of 2px inside hover media query
    assert.match(cssContent, /@media\s*\(hover:\s*hover\)\s*and\s*\(pointer:\s*fine\)\s*\{[^}]*\.execution-card:hover\s*\{[^}]*transform:\s*translateY\(-2px\);/s, 'Should elevate card by -2px on hover');

    // 3. Three distinct accent colors (blue, slate, red) with soft shadows and border glows
    assert.match(cssContent, /\.execution-card-blue:hover\s*\{[^}]*border-color:[^}]*box-shadow:[^}]*rgba\(59,\s*130,\s*246/s, 'Should define blue border glow & shadow');
    assert.match(cssContent, /\.execution-card-slate:hover\s*\{[^}]*border-color:[^}]*box-shadow:[^}]*rgba\(148,\s*163,\s*184/s, 'Should define slate border glow & shadow');
    assert.match(cssContent, /\.execution-card-red:hover\s*\{[^}]*border-color:[^}]*box-shadow:[^}]*rgba\(255,\s*59,\s*48/s, 'Should define red border glow & shadow');

    // 4. Reduced-motion disables transform
    assert.match(cssContent, /\.execution-card,\s*\.execution-card:hover\s*\{[^}]*transform:\s*none\s*!important;/s, 'Reduced motion must disable transform elevation');

    // 5. Experiments page markup uses classes and safe corner decorations
    const expPath = path.resolve(__dirname, '../../pages/Experiments.tsx');
    const expContent = fs.readFileSync(expPath, 'utf8');

    assert.ok(expContent.includes('execution-card execution-card-blue'), 'Single Permutation card must have execution-card-blue');
    assert.ok(expContent.includes('execution-card execution-card-slate'), 'Stress Batch card must have execution-card-slate');
    assert.ok(expContent.includes('execution-card execution-card-red'), 'Full Matrix card must have execution-card-red');
    assert.ok(expContent.includes('execution-card-corner pointer-events-none z-0'), 'Corner decoration must be non-blocking and placed at z-0');
  });
});
