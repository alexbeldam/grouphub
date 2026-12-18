<p align="center">
  <img src="public/favicon.svg" width="100" alt="UFMGrupos Logo">
</p>

<h1 align="center"><strong>UFMGrupos 🎓</strong></h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" />
  <img src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-333333?style=for-the-badge&logo=opensourceinitiative&logoColor=white" />
</p>

<p align="center">
 <a href="#about-the-project">About the Project</a> |
 <a href="#how-it-works">How It Works</a> |
 <a href="#tech-stack">Tech Stack</a> |
 <a href="#getting-started">Getting Started</a> |
 <a href="#project-structure">Project Structure</a> |
 <a href="#contributing">Contributing</a> |
 <a href="#deployment">Deployment</a> |
 <a href="#license">License</a>
</p>

<p align="center">
  <b>A public directory of university WhatsApp groups and channels</b>
</p>

<p align="center">
  <a href="https://alexbeldam.github.io/ufmgrupos/">📱 Visit the site</a>
</p>

<br/>

<h2 id="about-the-project">📖 About the Project</h2>

**UFMGrupos** is a mobile-first public directory of university WhatsApp groups and channels, run by an independent group of students. Visitors browse and search listings by category, join a group or follow a channel, suggest new listings, and report ones that are broken or inappropriate. A small admin area lets the maintainers review suggestions and reports.

> **Disclaimer:** UFMGrupos is an independent, student-run project. It is not affiliated with, sponsored by, endorsed by, or in any way officially connected to the Universidade Federal de Minas Gerais (UFMG) or any other university. It is also not affiliated with WhatsApp or Meta. All names and trademarks belong to their respective owners, and the groups and channels listed are created and managed by their own admins.

<h2 id="how-it-works">🧠 How It Works</h2>

Three pillars shape the design, all driven by the fact that the browser is untrusted:

- **Public Reads, Guarded Writes:** the client reads categories and listings straight from Supabase through the anon key, limited by RLS and column-level grants. Every public write (suggestions, reports, invite delivery) goes through an Edge Function that verifies Cloudflare Turnstile first.
- **Invite Codes Stay Server-Side:** a listing's invite code is never part of the public payload or the page. It is only fetched when the visitor clicks Join or Follow, and the invite URL is built on the server.
- **Humans Make Every Takedown:** reports never change a listing's status on their own. Every status change is an authenticated admin action, and handled submissions and reports are hard-deleted, personal data included.

<h2 id="tech-stack">🧰 Tech Stack</h2>

| Layer    | Tools                                                                              |
| -------- | ---------------------------------------------------------------------------------- |
| Frontend | React, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui (Radix), Lucide icons |
| Client   | React Query, `react-i18next` (pt-BR), Fuse.js, `HashRouter`                        |
| Backend  | Supabase: PostgreSQL (RLS, PL/pgSQL RPCs), Auth, Edge Functions (Deno)             |
| Edge     | Cloudflare Turnstile (bot check) and a Cloudflare Worker (keep-alive)              |
| Tooling  | pnpm workspace, Vitest, pgTAP, Prettier, GitHub Actions                            |
| Hosting  | GitHub Pages (static frontend), Supabase Free and Cloudflare Free                  |

<h2 id="getting-started">🚀 Getting Started</h2>

Our stack uses the **`pnpm`** package manager and the **Supabase CLI** for the local stack.

### Prerequisites

1. [Node.js](https://nodejs.org/) 22 or newer
2. [pnpm](https://pnpm.io/)
3. [Docker](https://www.docker.com/) (needed by the local Supabase stack and `pnpm db:test`)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/alexbeldam/ufmgrupos.git
cd ufmgrupos

# 2. Install dependencies and create the local env files
pnpm install
cp .env.example .env
cp supabase/functions/.env.example supabase/functions/.env

# 3. Start the local Supabase stack, then the Edge Functions and the dev server
#    (each in its own terminal)
pnpm stack:start
pnpm functions:serve
pnpm dev
```

Fill `VITE_SUPABASE_ANON_KEY` in `.env` with the anon key printed by `pnpm exec supabase status`. Local development and CI use Cloudflare's Turnstile test keys, already present in the example files. Never use them in production.

### Running and Testing

| Command                | Description                                                               |
| ---------------------- | ------------------------------------------------------------------------- |
| `pnpm dev`             | Vite dev server                                                           |
| `pnpm build`           | Production build into `dist/`                                             |
| `pnpm stack:start`     | Start the local Supabase stack (needs Docker); `pnpm stack:stop` stops it |
| `pnpm functions:serve` | Serve the Edge Functions locally with `supabase/functions/.env`           |
| `pnpm typecheck`       | `tsc --noEmit` for the app and the Worker                                 |
| `pnpm test`            | Vitest (client, Edge Functions and Worker tests)                          |
| `pnpm db:test`         | pgTAP through `supabase test db` (needs Docker and a running local stack) |
| `pnpm db:seed:check`   | Reruns the seed and fails if it changes the categories (same needs)       |
| `pnpm types:gen`       | Regenerate `src/types/database.ts` from the local database                |
| `pnpm types:check`     | Fail if `src/types/database.ts` is out of sync with the migrations        |
| `pnpm db:seed:dev`     | Load mock listings into the local database (development only)             |
| `pnpm format`          | Prettier, write mode (`pnpm format:check` only verifies)                  |
| `pnpm worker:deploy`   | `wrangler deploy` for the keep-alive Worker (run by the deploy workflow)  |

The repository is a pnpm workspace: the app at the root and `workers/keepalive`. `supabase/` is not a pnpm package.

<h2 id="project-structure">🗂️ Project Structure</h2>

```text
src/
  components/
    ui/          shadcn/ui primitives, generated by the CLI
    features/    app components, one PascalCase folder each, tests colocated
    commons/     small reusable pieces built on the primitives
  pages/         one folder per route
  hooks/         React Query and other hooks, one file per topic
  services/      Supabase client, queries and persisters (no React)
  utils/         pure functions shared across features
  types/         generated database types and domain types
  locales/       pt-BR copy
supabase/
  migrations/    schema, access control and RPCs, one new file per change
  functions/     Edge Functions (index.ts, handler.ts, store.ts) and _shared/
  tests/         pgTAP tests
  dev/           development-only data
workers/
  keepalive/     Cloudflare Worker that keeps the Supabase project active
docs/            style guide for the public interface (docs/style-guide.md)
.github/         CI and deploy workflows
```

<h2 id="contributing">🤝 Contributing</h2>

Pull requests are welcome. Before diving in, take a look at [CONTRIBUTING.md](CONTRIBUTING.md) for dev setup, where each kind of logic lives, and test expectations. The highlights:

- Use `pnpm` only. Never `npm` or `yarn`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `chore:`, and so on).
- Tests come first, and every schema change is a new migration with a pgTAP test.

<h2 id="deployment">☁️ Deployment</h2>

Pull requests into `main` run format, type check, unit tests, database tests and the build. Every push to `main` repeats the verification and, if it passes, applies the migrations and deploys the Edge Functions and the keep-alive Worker when the backend changed, and publishes the frontend as static assets on GitHub Pages when the frontend changed. Changes that touch neither, such as documentation, skip the pipeline. Deploys only ever happen through the GitHub Actions workflow.

The workflow expects these in the repository settings:

- **Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY`, `VITE_CONTACT_EMAIL`, `SUPABASE_PROJECT_REF`, `SUPABASE_POOLER_HOST` (the session pooler host from the dashboard's Connect dialog, for example `aws-0-us-east-1.pooler.supabase.com`)
- **Secrets:** `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

Edge Function secrets (`TURNSTILE_SECRET_KEY`, `IP_HASH_SALT`) are set directly on the Supabase project, never from the workflow. A missing variable or secret fails the run with a summary naming it.

<h2 id="license">📄 License</h2>

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.
