# StudySmart — Admin (Vue 3, Vuetify, Vite)

Content management for StudySmart: subjects and topics, prerequisites, questions, resources, flashcards, algorithm
configuration versions, email templates, CMS pages and a student list. It talks to the StudySmart API in
`study_smart-web` (`/api/v1/studysmart/admin`), and only content managers and administrators can sign in.

## Setup
```bash
pnpm install
cp .env.example .env              # set VITE_API_URL to the StudySmart API address
pnpm dev                          # or: pnpm build
```

## Layout
- `src/studysmart/` — routes, layout, sign-in, and the content screens (`pages/`) with the API client (`api/`)
- `src/plugins/` — Vuetify (theme in `plugins/vuetify/index.ts`), icons, router
- `src/utils/plugins.ts` — loads every plugin folder at start-up
