## Decisions
- The homepage is a public product page. Account routes retain their server authentication guards; the root auth provider only mounts on account routes.
- The demo renders shared dashboard, checklist, and table components with a route-scoped repository context. Every project/task action uses the chosen adapter, including nested editors.
- The demo stores versioned fictional state in sessionStorage per tab, with an in-memory fallback. Reset recreates fixtures and clears transient interaction state.
- Dark navy and warm amber are the default visual identity. Saved explicit light/dark choices persist. All routes share the same tokens and accessible controls.
- Templates and counts are generated from the application configuration. API and availability pages retain their URLs but explicitly describe current limitations.
