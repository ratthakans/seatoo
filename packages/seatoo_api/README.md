# seatoo_api

Typed Dart client for SEATOO `/api/v1`, shared by `apps/partner_app` and `apps/client_app`.

- **Source of truth:** `docs/api/openapi.yaml`. This package is hand-written to match it (no Java on the
  build machine for openapi-generator). When the spec changes, update `lib/src/models.dart` and
  `lib/src/client.dart` in the same PR.
- Auth: `POST /api/v1/auth/verify` with `client: "app"` returns an opaque token; the client sends it as
  `Authorization: Bearer <token>`.
- Errors: every non-2xx becomes `ApiException(status, code)` where `code` is the API's `error` string.

Run tests: `dart test` (in this folder).
