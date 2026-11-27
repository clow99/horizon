# Showcase validation

Validated locally on October 29, 2026. The active checkout preserves the five existing archive edits; the original archive remains unchanged.

- Next 15.5.28 / React 19.1.10 production build passed.
- Jest: 117 tests across 13 suites passed with coverage disabled.
- Demo model: 9 tests passed.
- Anonymous production browser suite: 5 tests passed, including no live API requests, edits across views/refresh, reset, archiving, keyboard focus, and unavailable storage.
- Public browser review: 60 route/viewport/theme combinations passed without horizontal overflow, browser errors, placeholder links, or authentication API requests.
- Authenticated route regression tests run actual handlers and SQL against disposable SQLite, including ownership, partial updates, archive/order rollback, and deletion. Real Google consent and a configured MySQL server were not exercised.
- Runtime dependency audit: zero known advisories. PostCSS is overridden to a patched compatible version to retain the Next 15 framework.
- Full source lint passed with one pre-existing anonymous-default-export warning in tailwind.config.mjs.

## Local preview

Run npm.cmd ci, npm.cmd run build, then npm.cmd run start -- --hostname 127.0.0.1 --port 3403. The public website and /demo work without a database or sign-in. Authenticated routes require the existing documented Google/MySQL environment settings, which were not copied from the archive. Demo fixtures stay in per-tab session storage; Reset demo restores them.

Portfolio screenshots were captured from the production build at 2560 by 1440 pixels using fictional demo data. Publication, source commits, and production configuration are separate delivery steps.
