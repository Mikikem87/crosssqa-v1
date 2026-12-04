# CrossSQA

[![CI](https://github.com/Mikikem87/crosssqa-v1/actions/workflows/ci.yml/badge.svg)](https://github.com/Mikikem87/crosssqa-v1/actions/workflows/ci.yml)


Reusable Playwright + TypeScript framework for UI smoke/regression, security baselines, accessibility, and API contract testing across web applications.

## What it demonstrates

- Adapter-driven test design that keeps application routes and selectors out of generic assertions
- UI, API, security, and accessibility coverage with Playwright and axe-core
- Chromium, Firefox, WebKit, mobile, and tablet project configuration
- Explicitly scoped assertions that distinguish verified behavior from site-specific checks
- CI type checking, helper tests, and Playwright test discovery, with an opt-in fixture-app smoke job

## Test coverage

| Suite | Coverage |
| --- | --- |
| Smoke | Configured route loading, page/console errors, failed responses, headings, and login form visibility |
| Security | Configured response headers, anonymous protected-page rejection/redirect, explicit route contracts, optional two-tenant resource isolation |
| Accessibility | Separate axe scans, accessible form names, recorded Tab/Shift+Tab focus movement, landmarks, and configured behavior checks for skip links, dialogs, live regions, and reduced-motion probes |
| API | Health, JSON collection shape, configured existing/missing detail resources, auth rejection, and configured pagination size/order/metadata |

Some checks need application-specific settings. Tenant isolation requires two separate bearer tokens and tenant-owned resource paths. CRUD mutation tests are separate, each uses its own generated resource, and all are skipped unless the disposable API target is explicitly confirmed. A generic status check alone is not treated as proof of tenant isolation, authorization, or export limits.

## Baseline checks vs. full behavior validation

Baseline checks are reusable, shallow signals: a configured route responds, expected content is present, required headers exist, an axe scan reports configured impact levels, and API responses match basic status/shape expectations. They help catch regressions but do not prove a business or security property by themselves.

Full behavior validation needs app-specific expectations, identities, data, and interactions. Examples include:

- Security headers checked against configured exact values or regular-expression patterns (presence-only is the default).
- Authentication and authorization tested against protected content and documented denial behavior.
- Tenant isolation tested with two different tokens and tenant-owned resources.
- Export limits and pricing rules checked against returned data or resulting totals, not just status codes.
- Mutating API lifecycles checked with isolated records, read-back, and cleanup.
- Accessibility interactions tested through configured reduced-motion probes, live-region changes, and dialog focus behavior.

The controlled fixture suite provides both passing and deliberately failing examples for shared UI helpers. Run it locally with `npm run test:fixture-app`; the separate `fixture-smoke` GitHub Actions job is opt-in via the `workflow_dispatch` input `run_fixture_smoke`. The default CI job remains independent of any target application.

## Architecture

```text
Environment + site adapter
            |
            v
Reusable helpers + page objects
            |
            v
Smoke | Security | Accessibility | API tests
            |
            v
Application under test (Playwright browser/device projects)
```

Site-specific routes, selectors, API contracts, security scenarios, and expected content are configured in `tests/config/site.config.ts`. Shared assertions and URL resolution live in `tests/helpers/`.

## Getting started

Requirements: Node.js 22.12 or later and npm.

### 1. Quick Start (No external app required)

Install dependencies and run the built-in fixture suite locally:

```bash
npm ci
npx playwright install chromium
npm run test:fixture-app
```

### 2. Configure a target application

To test against your own application, install the browsers and define your environment variables:

```bash
npx playwright install
```

```text
BASE_URL=https://your-test-app.example
API_BASE_URL=https://your-test-app.example
```

Update `tests/config/site.config.ts` with your app's actual routes, selectors, and paths.

### Run tests

```bash
npm run typecheck
npx playwright test
```

Run an individual suite:

```bash
npm run test:smoke
npm run test:security
npm run test:a11y
npm run test:api
```

### Run the Juice Shop adapter

Start the locally installed Juice Shop container, then run:

```bash
npm run test:juice-shop
```

The adapter defaults to `http://127.0.0.1:3000`; override it with `JUICE_SHOP_BASE_URL` if your local instance uses another address. This dedicated, read-only spec checks the product catalog UI and product-search API. It does not run the generic `/users` API suite or perform security challenges, login attempts, or data mutations against Juice Shop.

The Playwright configuration runs projects fully in parallel by default. `PROCESS.md` describes a recommended manual triage order; it is not an enforced sequential CI gate. Default CI installs Chromium and runs type checking, isolated helper tests, and test discovery. The optional fixture smoke job runs only against the in-repository controlled app; other app-dependent suites require a configured target and are not run by default.

### Safe API mutation testing

The create/update/delete lifecycle and invalid-create test are skipped by default. Run them only against a disposable test environment by setting both variables to the exact API base URL:

```text
ALLOW_API_MUTATIONS=true
API_MUTATION_TARGET=https://your-test-app.example/api
```

Create, update, and delete run as separate tests. Each creates its own uniquely named resource, verifies the specific operation, and attempts cleanup if an assertion fails. Never enable these against production data.

### Optional tenant isolation

To run the tenant isolation test, configure all four values using separate test identities and a known record path belonging to each tenant:

```text
TENANT_A_TOKEN=<tenant-a-test-token>
TENANT_A_RESOURCE_PATH=/tenants/a/records/known-id
TENANT_B_TOKEN=<tenant-b-test-token>
TENANT_B_RESOURCE_PATH=/tenants/b/records/known-id
```

The test verifies each identity can read its own resource and receives `403` or `404` when requesting the other tenant’s resource. It does not test export limits or pricing authorization. Keep tokens out of source control.

## Live-site example

`tests/idavidov.spec.ts` is an explicitly scoped public-site example. In the latest v1.1 validation, 3 of 5 checks passed and 2 failed: the homepage response was missing all five configured security headers, and axe found a critical invalid `aria-controls` reference on a “Load more posts” button. Header validation and the axe scan run independently, so both findings are visible in one run. See `LIVE_SITE_REPORT.md` for details and rerun the spec for current results:

```bash
npx playwright test tests/idavidov.spec.ts --project=chromium
```

## Repository guide

- `TECHDOC.md` — technical design and test behavior
- `CHECKLIST.md` — QA execution and release checklist
- `ARCHITECTURE.md` — architecture diagram
- `PROCESS.md` — recommended manual QA workflow
- `MASTER_GUIDE.md` — consolidated guide
- `LIVE_SITE_REPORT.md` — historical live-site observations
- `JUICE_SHOP_ADAPTER.md` — local Juice Shop adapter and test scope

## Version and license

Current project version: **1.1.0**
License: **ISC** (see `LICENSE`).

Repository: https://github.com/Mikikem87/crosssqa-v1
