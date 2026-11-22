# QA Checklist

## Evidence level

- [ ] Label route/status/shape/header-presence checks as baseline signals; do not treat them alone as proof of authorization, tenant isolation, export limits, or pricing rules.
- [ ] For full behavior claims, configure expected values, protected content, identities, owned data, and observable outcomes specific to the application.
- [ ] Use `npm run test:fixture-app` to verify shared helpers against both healthy and intentionally broken local pages.
- [ ] Treat the optional CI fixture smoke job as fixture validation only, not as a substitute for testing the target application.

## 1. Pre-run setup

- [ ] Confirm the target app URL is available and reachable.
- [ ] Confirm browser environment and viewport matrix is configured.
- [ ] Confirm `BASE_URL` and API base URL are correct.
- [ ] Confirm login selectors and protected routes match the real app.
- [ ] Confirm required route list matches the current app pages.
- [ ] Confirm expected titles and page text are aligned with the app.
- [ ] Confirm environment variables are set for auth and API endpoints.
- [ ] Confirm the app server or environment is running before executing UI/API tests.
- [ ] Confirm any mutation-test target is a disposable test environment before explicitly enabling mutations.
- [ ] Keep tenant test tokens in environment variables; never commit them.

## 2. Smoke/regression checks

- [ ] Home page loads without console errors.
- [ ] Login page loads without console errors.
- [ ] Protected page route loads or redirects correctly.
- [ ] No page-level JS exceptions are thrown.
- [ ] No failed HTTP responses occur on critical routes.
- [ ] Required headings are visible.
- [ ] Required page text is visible.
- [ ] Core UI controls are visible and usable.
- [ ] Page title matches expected value.

## 3. Accessibility checks

- [ ] Run axe scan on key pages.
- [ ] No critical accessibility issues remain.
- [ ] Form controls have accessible labels.
- [ ] Real Tab presses move focus through visible interactive controls.
- [ ] Shift+Tab moves focus back and returns to the expected forward focus target.
- [ ] Configured dialogs contain focus and restore it to the opener after closing.
- [ ] Configured live-region checks verify an announcement after a real state change.
- [ ] Configured reduced-motion checks verify a probe's computed style changes to the expected value.
- [ ] Page has a main landmark.
- [ ] Page includes a clear heading structure.
- [ ] Login form remains keyboard usable.
- [ ] Configured reduced-motion probe changes from its default computed value to the expected reduced-motion value.

## 4. Security checks

- [ ] Required security headers exist on public pages; configured value/pattern checks are used when policy correctness is in scope.
- [ ] CSP, X-Frame-Options, X-Content-Type-Options, and Referrer-Policy are present.
- [ ] Unauthenticated users cannot access protected pages.
- [ ] Unauthenticated users cannot access sensitive API routes.
- [ ] Tenant isolation is verified with separate tenant identities and tenant-owned resources when configured.
- [ ] Export limits and pricing authorization have explicit app-specific assertions; generic route status alone is not evidence.
- [ ] Broken routes do not leak application errors.

## 5. API checks

- [ ] Health endpoint returns success status.
- [ ] List endpoint returns a JSON array with status 200.
- [ ] Configured existing detail resource returns 200; configured missing resource returns 404.
- [ ] Create, update, and delete are separate tests using per-test resources and cleanup; enable only on a disposable environment.
- [ ] Invalid payload rejection is checked separately from successful create.
- [ ] Pagination size, configured sort order, and response metadata are asserted, not just request acceptance.
- [ ] Response schema includes required fields.
- [ ] Configured protected API profile rejects unauthenticated requests with 401/403.

## 6. Browser and viewport coverage

- [ ] Chromium desktop checks pass.
- [ ] Firefox desktop checks pass.
- [ ] WebKit checks pass.
- [ ] Mobile layout checks pass.
- [ ] Tablet layout checks pass.
- [ ] Responsive layout still exposes required controls and headings.

## 7. Regression gate

- [ ] No open console or page errors in critical flows.
- [ ] No critical accessibility violations.
- [ ] No unauthorized access to protected routes.
- [ ] No broken route or failed API contract on critical paths.
- [ ] Results are recorded and linked to the relevant app build or release.
- [ ] CI typecheck and Playwright test discovery pass; note that these checks do not execute the app-dependent suites.

## 8. Sign-off

- [ ] QA has reviewed the results for all priority routes.
- [ ] Security team has reviewed any failure that impacts auth or tenant isolation.
- [ ] Product owner has confirmed the tested user flows match the expected behavior.
- [ ] Release can proceed or blockers are documented.
