import { expect, test } from '@playwright/test';
import {
  assertFormLabels,
  assertDialogKeyboardBehavior,
  assertKeyboardNavigation,
  assertLiveRegionAnnouncement,
  assertNoBrokenRoutes,
  assertNoCriticalA11yIssues,
  assertReducedMotionPreference,
  assertRouteContent,
  assertSecurityHeaders,
  gotoAndCollectErrors,
  runAxeScan,
} from './helpers/qa';
import { FixtureApp, startFixtureApp } from './fixtures/fixture-app';

let fixture: FixtureApp;

async function captureFailure(action: () => Promise<unknown>): Promise<Error> {
  try {
    await action();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the assertion to fail, but it passed.');
}

function captureSynchronousFailure(action: () => void): Error {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the assertion to fail, but it passed.');
}

test.describe('CrossSQA fixture app', () => {
  test.beforeAll(async () => {
    fixture = await startFixtureApp();
  });

  test.afterAll(async () => {
    await fixture.close();
  });

  test('error collection passes on a healthy page and detects server, console, and page errors', async ({ page }) => {
    const healthy = await gotoAndCollectErrors(page, '/', fixture.baseURL);
    expect(healthy.consoleErrors).toEqual([]);
    expect(healthy.pageErrors).toEqual([]);
    expect(healthy.failedResponses).toEqual([]);

    const serverError = await gotoAndCollectErrors(page, '/bad/server-error', fixture.baseURL);
    expect(serverError.failedResponses).toContain(503);

    const consoleError = await gotoAndCollectErrors(page, '/bad/console-error', fixture.baseURL);
    expect(consoleError.consoleErrors).toContain('fixture console error');

    const pageError = await gotoAndCollectErrors(page, '/bad/page-error', fixture.baseURL);
    expect(pageError.pageErrors.join(' ')).toContain('fixture page error');
  });

  test('route content checks the current page without navigating and rejects missing content', async ({ page }) => {
    await page.goto(fixture.baseURL);
    const currentUrl = page.url();

    await assertRouteContent(page, {
      path: '/',
      expectedHeading: 'CrossSQA Fixture App',
      expectedText: ['A controlled local page'],
    });
    expect(page.url()).toBe(currentUrl);

    const failure = await captureFailure(() => assertRouteContent(page, {
      path: '/',
      expectedText: ['content that is not present'],
    }));
    expect(failure.message).toContain('Expected: visible');
  });

  test('broken-route helper accepts healthy routes and rejects server failures', async ({ page }) => {
    await assertNoBrokenRoutes(page, [{ path: '/' }], fixture.baseURL);

    const failure = await captureFailure(() =>
      assertNoBrokenRoutes(page, [{ path: '/bad/server-error' }], fixture.baseURL),
    );
    expect(failure.message).toContain('No broken route');
  });

  test('security headers support presence, exact values, and patterns', async ({ page }) => {
    const goodResponse = await page.goto(`${fixture.baseURL}/headers/good`);
    expect(goodResponse).toBeTruthy();
    assertSecurityHeaders(goodResponse!.headers(), [
      'x-frame-options',
      { name: 'x-fixture-policy', value: 'mode=locked; version=1' },
      { name: 'content-security-policy', pattern: "default-src 'self'" },
    ]);

    const badResponse = await page.goto(`${fixture.baseURL}/bad/headers`);
    expect(badResponse).toBeTruthy();
    const failure = captureSynchronousFailure(() => assertSecurityHeaders(badResponse!.headers(), [
      'permissions-policy',
      { name: 'x-fixture-policy', value: 'mode=locked; version=1' },
      { name: 'x-fixture-policy', pattern: '^mode=locked' },
    ]));
    expect(failure.message).toContain('Security header validation failed');
    expect(failure.message).toContain('did not equal the expected value');
    expect(failure.message).toContain('did not match the configured pattern');

    const invalidPattern = captureSynchronousFailure(() => assertSecurityHeaders(
      badResponse!.headers(),
      [{ name: 'x-fixture-policy', pattern: '[' }],
    ));
    expect(invalidPattern.message).toContain('Invalid pattern configured');
  });

  test('form labels pass for associated labels and fail when a label is removed', async ({ page }) => {
    await page.goto(fixture.baseURL);
    await assertFormLabels(page);

    await page.goto(`${fixture.baseURL}/bad/form`);
    const failure = await captureFailure(() => assertFormLabels(page));
    expect(failure.message).toContain('Form control lacks an accessible name');
  });

  test('keyboard checks record focus movement and reject a page without tabbable controls', async ({ page }) => {
    await page.goto(fixture.baseURL);
    const sequence = await assertKeyboardNavigation(page);
    expect(sequence.length).toBeGreaterThan(1);

    await page.goto(`${fixture.baseURL}/bad/keyboard`);
    const failure = await captureFailure(() => assertKeyboardNavigation(page));
    expect(failure.message).toContain('keyboard-focusable control');
  });

  test('axe helper passes a valid page and identifies a critical ARIA regression', async ({ page }) => {
    await page.goto(fixture.baseURL);
    const goodScan = await runAxeScan(page);
    expect(goodScan.violations.filter((violation) => violation.impact === 'critical')).toEqual([]);
    assertNoCriticalA11yIssues(goodScan.violations);

    await page.goto(`${fixture.baseURL}/bad/aria`);
    const badScan = await runAxeScan(page);
    expect(badScan.violations.map((violation) => violation.id)).toContain('aria-valid-attr-value');
    const failure = captureSynchronousFailure(() => assertNoCriticalA11yIssues(badScan.violations));
    expect(failure.message).toContain('Critical accessibility violations');
  });

  test('configured reduced-motion, live-region, and dialog checks validate behavior', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(fixture.baseURL);
    await assertReducedMotionPreference(page, {
      selector: '#motion-probe',
      cssProperty: 'transition-duration',
      expectedValue: '0s',
    });

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await assertLiveRegionAnnouncement(page, {
      triggerSelector: '#announce',
      regionSelector: '#fixture-status',
      expectedText: 'Saved successfully',
    });

    await assertDialogKeyboardBehavior(page, {
      openSelector: '#dialog-open',
      dialogSelector: '#fixture-dialog[open]',
      closeSelector: '#dialog-close',
    });
  });
});
