# Saaradhi — The Right Ride for Every Journey.

A Kerala tourist bus marketplace built with React, TypeScript, TanStack Start (Vite) and Tailwind v4. Works out of the box with mock data and is ready to integrate with a FastAPI backend.

## Run locally

```sh
npm ci
npm run dev
npm test
npm run build
```

## FastAPI integration

Leave `VITE_API_BASE_URL` empty for the complete mock experience. Configure it to an absolute FastAPI base URL (e.g. `http://localhost:8000/api/`) to use live services. Allow your frontend origin in FastAPI CORS. Service modules under `src/services/api` define the endpoint contracts; entity interfaces use snake_case in `src/types/index.ts`.

- `client.ts`: shared JSON, multipart, query parameter, bearer token and typed error handling.
- `busService`: search, details, fleet CRUD, amenities and multipart photographs.
- `locationService`: centralized district/locality tree, including nearby lookup contract.
- `authService`: profile and saved buses, plus login token contract.
- `inquiryService`: creates a trip inquiry and returns its conversation ID.
- `chatService`: conversation history, message/offer submission and subscriptions; WebSocket endpoint `/ws/conversations/{id}`.
- `availabilityService`: bulk date status updates.
- `bookingService`: reads customer/operator booking requests.
- `operatorService`: operator profiles and directory.

The multi-step editor sends `payload` (JSON metadata), repeated `files`, and corresponding `file_categories` using FormData. Live endpoints should return the typed DTOs used by the service methods. Availability and prices are indicative, not booking guarantees.

## Demo behavior

Mock data lives only in `src/services/mock`. Changes, saved buses, profile updates and chats exist in memory for the current browser session; reload restores sample data. Uploaded images are browser previews, not durable uploads. Generated photos, sample contact numbers and testimonials are illustrative. No payments are taken.

`RoleGate` and `useSession` are role-switch placeholders, not actual authentication/security. Customer pages use sample customer `cus-1`; operator pages use sample operator `op-1`. Replace these with authenticated identity before production. Backend authorization, WebSocket authentication/reconnection, image storage and real booking confirmation are intentionally left for FastAPI. Protected customer/operator routes use client-only rendering so future browser bearer tokens are available for their service reads; public pages use SSR-compatible loaders.

## Structure

Content routes live in `src/routes` instead of a `src/pages` folder because this project's router is TanStack Router. Shared views are in `src/components/{layout,common,search,buses,operator,chat}`. Query definitions and metadata helpers live in `src/lib/marketplace.ts`. Global visual tokens are in `src/styles.css`. Tests cover combined discovery filters and route matching.
