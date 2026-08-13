---
name: api-types-authaxios-coverage
description: Adds TypeScript types to API modules and improves test coverage using the authAxios mock pattern (real @/api, mocked AuthAxios routes). Use when typing src/api files, increasing API coverage, migrating tests off jest.mock('@/api'), or tasks like XPL-* API typing/coverage work.
---

# API Types + authAxios Test Coverage

Add types to API functions and tests that exercise real API code through mocked HTTP routes.

## Before You Start

Ask for the Jira ticket if the user mentions one (e.g. XPL-1508). Use it in branch name, commit, and PR title: `[XPL-####] …`.

## Workflow

```
Progress:
- [ ] 1. Identify target API file and used functions
- [ ] 2. Add types (payloads + axios generics)
- [ ] 3. Find or create tests for functions actually used in the app; assert return data shape (UI or `resolves.toEqual`)
- [ ] 4. Migrate tests to authAxios pattern
- [ ] 5. Verify coverage on the API file
```

---

## Step 1: Research

1. Read the target `src/api/*.api.ts` (or `*.legacy.api.ts`) file.
2. Grep for imports/usages in `src/components`, `src/views`, tests.
3. **Only type and test functions used in the app** — skip dead exports unless asked.
4. Find nearest typed API for conventions:
   - `src/api/campaigns.api.ts` + `src/api/types/campaigns.api.types.ts`
   - `src/api/checkout-flows.api.ts`
   - `src/api/comments.api.ts` + `src/api/types/comments.api.types.ts`
5. Find nearest spec using authAxios:
   - `tests/unit/components/Settings/TeamSettings.spec.js`
   - `tests/unit/components/Tasks/TasksSidebar.spec.js`
   - `tests/unit/api/contacts.api.spec.ts` (direct API unit tests — use only when component tests aren't practical)

---

## Step 2: Add Types

### File layout

| API file | Types file |
|----------|------------|
| `src/api/foo.api.ts` | `src/api/types/foo.api.types.ts` |

Legacy APIs follow the same pattern: `checkout-flows.legacy.api.types.ts`.

### What to type

**Do type:**
- Function parameters (`payload`, `params`, IDs)
- `authAxios.get/post/put/patch/delete<ResponseType>(…)` generics

**Default: do not type** unless the user asks:
- Function return types (`Promise<…>`)
- Re-exports of types from the API module (import types from `./types/…` in consumers instead)

### Parameter defaults

When typing parameters, grep all usages in `src/components`, `src/views`, and tests.

- **Keep defaults** when callers omit arguments — e.g. pagination (`page = 1`), optional query objects (`params = {}`), or flags only passed sometimes.
- **Remove defaults** when every call site passes all arguments explicitly. Use required typed parameters instead (`page: number`, not `page = 1`). This makes the contract explicit and catches missing arguments at compile time.

Example: if the only caller is `getChildAccountsDailyLandingPageSales(currentPage, perPage, sortField, sortOrder)`, drop `page = 1, limit = 10, sortField = null, sortOrder = null` from the API signature.

### Infer shapes from usage

- Component `.then((response) => …)` handlers
- Existing test mocks
- `tests/mock-data/*.mock.js` fixtures
- Reuse shared primitives from `src/api/types/accounts.integrations.api.types.ts` (`ResponseMessage`, `PaginatedMetadata`, etc.)

### API module template

```typescript
import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type { CreateFooPayload, CreateFooResponse } from './types/foo.api.types';

export async function createFoo(payload: CreateFooPayload) {
  const response = await authAxios.post<CreateFooResponse>('foos', payload);
  return response.data;
}

export async function deleteFoo(fooUuid: string) {
  const response = await authAxios.delete<ResponseMessage>(`foos/${fooUuid}`);
  return response.data;
}
```

### Types file template

```typescript
import type { ResponseMessage } from './accounts.integrations.api.types';

export interface CreateFooPayload {
  name: string;
  [key: string]: unknown; // when backend accepts extra fields
}

export interface Foo {
  id: number;
  uuid: string;
  name: string;
  [key: string]: unknown;
}

export interface CreateFooResponse extends ResponseMessage {
  foo: Foo;
}
```

Use `[key: string]: unknown` on entities with dynamic backend fields. Prefer explicit fields when usage is clear.

---

## Step 3: Add / Update Tests

### Critical rule: mock AuthAxios, not @/api

Tests that `jest.mock('@/api', () => ({ saveComment: jest.fn() }))` **do not execute** `src/api/*.ts` and **will not increase API coverage**.

Use this setup instead:

```javascript
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosPatch,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
```

Always call `resetIntegrationsAuthAxiosMocks()` in `afterEach`.

### Where to add tests

1. **Prefer existing component specs** that already call the API through user actions.
2. **Prefer Testing Library** (`render`, `screen`, `userEvent`, `waitFor`) over `mount` when practical.
3. Create a new component spec only when no existing spec covers the function.
4. Add `tests/unit/api/<name>.api.spec.ts` only when component tests aren't feasible (see `contacts.api.spec.ts`).

### Test intent (behavior-first)

Drive **user-visible outcomes**, not bare `api.fn` mock calls:

- Type in a form → submit → assert response data renders in the DOM
- Click delete → confirm → assert item removed after refetch
- Assert `$message` success/error when the component shows toasts

**Also assert the API returns the correct data when applicable.** The goal is to verify `response.data` from the real API module matches the typed shape and reaches the UI (or caller) intact — not only that `authAxios` was invoked.

| Test style | How to assert return data |
|------------|---------------------------|
| **Component (preferred)** | Assert fields from the mocked route response appear in the DOM or component state after the user action (body text, nested `author`, counts, list length, formatted timestamps). This proves the API module returned `response.data` and the component consumed it. |
| **Component + state** | When the UI doesn't surface every field, assert `wrapper.vm.<collection>` (or equivalent) matches the expected slice of the response after `flushPromises`. |
| **`tests/unit/api/*.spec.ts`** | Call the API function directly and assert the resolved value equals the mock `data` object: `await expect(saveComment(payload)).resolves.toEqual(expectedResponse)`. |

Example component assertions (return data visible in UI):

```javascript
// POST returns { message, comments: [{ body, author, created_at, … }] }
await waitFor(() => {
  expect(screen.getByText(newCommentBody)).toBeTruthy();
});
const commentRow = screen.getByText(newCommentBody).closest('.comment');
expect(within(commentRow).getByText('TU')).toBeTruthy(); // author initials from response
expect(within(commentRow).getByText('Formatted: 2025-01-21 12:45:20')).toBeTruthy();
expect(mockMessage).toHaveBeenCalledWith({
  type: 'success',
  message: 'Comment saved.', // message from response
});
```

Example direct API spec (`tests/unit/api/foo.api.spec.ts`):

```typescript
jest.mocked(authAxios.post).mockResolvedValueOnce({
  data: saveCommentResponse,
  status: 200,
  statusText: 'OK',
  headers: {},
  config: {} as AxiosError['config'],
});

await expect(saveComment(saveCommentPayload)).resolves.toEqual(saveCommentResponse);
expect(authAxios.post).toHaveBeenCalledWith('comments', saveCommentPayload);
```

Pair assertions when both apply:
1. **Request** — `authAxios.post` called with correct URL + payload
2. **Response** — returned/rendered data matches the typed mock shape (not just "was called")

**Do not** call `saveComment(payload)` directly in component tests unless debugging; reserve direct return-value assertions for `tests/unit/api/*.spec.ts` or infer returns via rendered output.

### Route setup

Map authAxios URLs to mock responses via setup helpers:

```javascript
beforeEach(() => {
  setupIntegrationsAuthAxiosGet({
    'scheduled-tasks/1': scheduledTaskMock,
  });
  setupIntegrationsAuthAxiosPost({
    comments: (_url, _config, body) => ({
      message: 'Comment saved.',
      comments: [{ …, body: body.body }],
    }),
  });
  setupIntegrationsAuthAxiosDelete({
    'comments/comment-uuid-1': { message: 'Comment deleted.' },
  });
  setupIntegrationsAuthAxiosPut({
    'scheduled-tasks/1': { message: 'Updated' },
  });
});
```

**Route key rules** (`tests/mock-data/auth-axios/resolveRoute.ts`):
- Exact keys match first: `'comments'`, `'scheduled-tasks/1'`
- Dynamic segments need exact keys **or** a wildcard entry already in route resolvers (e.g. `'campaigns/*'`, `'account-user/*'`)
- POST handlers receive `(url, config, body)` — use `body` to echo payload into the response shape
- For sequential GET responses (initial load + refetch), use a call-count closure:

```javascript
let fetchCount = 0;
setupIntegrationsAuthAxiosGet({
  'scheduled-tasks/1': () => {
    fetchCount += 1;
    return fetchCount === 1 ? withItems : empty;
  },
});
```

### Response shapes must match types

Mock data should satisfy the typed response interfaces so components render correctly. Include fields the UI reads (`message`, nested entities, `author`, timestamps, pagination).

---

## Step 4: Verify Coverage

Run targeted coverage on the API file:

```bash
npx jest path/to/spec.spec.js --coverage --collectCoverageFrom='src/api/target.api.ts'
```

Expect **100% statements** on the typed API file when all exported functions are exercised through authAxios.

If coverage is unchanged after adding component tests, the spec is still mocking `@/api` — migrate to authAxios.

---

## Reference Examples (this repo)

| Concern | File |
|---------|------|
| Typed API + axios generics | `src/api/comments.api.ts` |
| Types file | `src/api/types/comments.api.types.ts` |
| Component tests + authAxios | `tests/unit/components/Tasks/TasksSidebar.spec.js` |
| authAxios route helpers | `tests/mock-data/auth-axios/` |
| Direct API unit test fallback | `tests/unit/api/contacts.api.spec.ts` |
| Large typed API reference | `src/api/campaigns.api.ts` |
| Required params (no unused defaults) | `getChildAccountsDailyLandingPageSales` in `checkout-flows.legacy.api.ts` |

---

## Commit / PR

Follow repo conventions:

```
[XPL-####] Add types and authAxios test coverage for <module>.api.ts
```

PR summary bullets:
- Types added (payload + response interfaces)
- Tests migrated to authAxios pattern; return data asserted in UI or via `resolves.toEqual`
- Coverage result for the API file

## Anti-patterns

| Avoid | Why |
|-------|-----|
| `jest.mock('@/api', () => ({ fn: jest.fn() }))` | Skips real API module — no coverage |
| Asserting only `api.fn` or `authAxios.*` was called | Doesn't verify return data shape or UI |
| Asserting only HTTP was called, not response content | Misses regressions in `return response.data` or wrong shapes |
| Re-exporting types from API module | User preference: import from `./types/` |
| Adding return types without being asked | Keep signatures minimal unless requested |
| Guessing response shapes | Infer from components/tests, not imagination |
| Keeping parameter defaults when every caller passes all args | Defaults imply optional args; required typed params document the real contract |
