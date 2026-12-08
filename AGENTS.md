## Marketplace architecture

- Keep all content in TanStack file routes with shared shell in the root; this preserves type-safe URLs and page-specific metadata.
- Read marketplace data through centralized services and TanStack Query options in `src/lib/marketplace.ts`; this keeps the UI independent of mock vs FastAPI data sources.
- Mutations must invalidate relevant Query caches after service calls; this keeps customer and operator views consistent within the demo session.
- Use `RoleGate` only as an explicitly labeled demo session placeholder, not as production authorization; the future FastAPI backend must enforce access.
- Keep bus form images as typed File/preview entries until service submission builds multipart data; this supports future FastAPI uploads without changing the editor.
