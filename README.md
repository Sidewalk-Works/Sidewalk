# Sidewalk

**A civic reporting and accountability platform that helps communities report local issues, track their resolution, and build transparent records of public action.**

Sidewalk is open-source software released under the [MIT License](LICENSE). Source code: <https://github.com/Sidewalk-Works/Sidewalk>.

## Contents

- [Project overview](#project-overview)
- [Why Sidewalk](#why-sidewalk)
- [Core features](#core-features)
- [Architecture and system overview](#architecture-and-system-overview)
- [Technology stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Database setup and migrations](#database-setup-and-migrations)
- [Running the application locally](#running-the-application-locally)
- [Testing](#testing)
- [API documentation](#api-documentation)
- [Stellar resolution certificates](#stellar-resolution-certificates)
- [Contributing](#contributing)
- [Security](#security)
- [Project ecosystem](#project-ecosystem)
- [License](#license)

## Project overview

Sidewalk gives residents a shared, public place to report problems in their neighbourhoods (potholes, blocked drains, broken streetlights, uncollected waste), follow what happens next, and see who said what about it. Reports move through an explicit lifecycle. Every change is recorded with who made it and in what role, and a claim that a problem has been fixed is kept separate from an independent check that it has.

The people it serves:

- **Residents** file reports with a location and photographs, follow reports, comment and flag content.
- **Moderators and administrators** (Sidewalk staff) review reports, moderate content, verify resolutions and review organisation applications.
- **Verified organisations** (for example a ward office or a utility) publish attributable official responses on reports connected to them.
- **Anyone** can read public reports, organisation profiles and the history of each report without an account.

## Why Sidewalk

Reporting a local problem is easy; knowing whether anyone acted on it is not. Sidewalk is built around a few principles that the code and its tests enforce:

- **A report is not an official acknowledgment.** Only a verified organisation, or Sidewalk staff acting as staff, can record an official step, and the interface says what each label does and does not mean.
- **Claimed is not verified.** A resolution starts as a claim. It becomes _verified_ only when a Sidewalk staff member who did not record it checks the supporting photographs.
- **History is append-only.** Status changes, official responses and corrections are added, never rewritten.
- **Private data stays private.** Public responses are built from explicit allow-lists, and internal notes, email addresses and moderation details are never served publicly.
- **Verification can be checked independently.** Each verified resolution can be anchored as a tamper-evident certificate on the Stellar network (optional; see [Stellar resolution certificates](#stellar-resolution-certificates)).

The detailed trust model is in [docs/architecture.md](docs/architecture.md).

## Core features

- **Reports:** create reports with a category, location (map pin, address search or coordinates) and photographs; creation is idempotent. Browse and search public reports; each report has a public history.
- **Lifecycle:** validated status transitions (submitted, under review, acknowledged, in progress, resolved, reopened, rejected, duplicate) shared by the API and the web app through one transition table.
- **Evidence:** image upload with validation and re-encoding, stored in S3-compatible storage (or on disk for development), with access-controlled delivery.
- **Independent resolution verification:** staff who did not record the resolution verify it against photographic evidence.
- **Comments, follows and notifications:** residents comment on and follow reports; in-app notifications and email are delivered through a transactional outbox.
- **Moderation:** content flags, moderator queues, hide/remove/restore decisions and private internal notes.
- **Verified organisations:** applications reviewed by administrators, members and invitations, official responses (acknowledgement, update, delay, out of remit, resolution claim, correction, withdrawal), and public organisation pages.
- **Accounts:** email confirmation, password reset, device sessions, rotating refresh tokens and account deletion (anonymisation).
- **Administration:** roles and suspension, categories, an audit log and an email delivery view for dead letters.
- **Stellar resolution certificates (optional, off by default):** a SHA-256 digest of each verified resolution published to Stellar Testnet and verifiable by anyone.

## Architecture and system overview

Sidewalk is a modular monolith in a pnpm workspace:

```text
apps/web            Next.js web application
apps/api            NestJS API (modular monolith) and the optional email worker
packages/contracts  Shared TypeScript types, lifecycle rules and limits (used by both apps)
docker/             PostgreSQL initialisation for local development
docs/               Architecture, security and operations documentation
scripts/            Environment initialisation and operations scripts
```

```mermaid
flowchart LR
  Browser["Browser"] --> Web["Web app<br/>Next.js :3000"]
  Web -- "/api/v1 proxy and server-side fetches" --> API["API<br/>NestJS :4000"]
  Contracts["packages/contracts<br/>shared types and lifecycle rules"] -. build time .-> Web
  Contracts -. build time .-> API
  API --> DB[("PostgreSQL<br/>data, rate limits, email outbox")]
  API --> Storage[("Object storage<br/>S3-compatible or local disk")]
  API --> Worker["Outbox worker<br/>in the API process or `pnpm worker`"]
  Worker --> SMTP["SMTP server"]
  API -. optional .-> Geocoder["Geocoder<br/>Nominatim"]
  API -. optional .-> Certificates["Certificate module<br/>Stellar gateway"]
  Certificates --> Horizon["Stellar Horizon<br/>Testnet"]
```

| Component                          | Responsibility                                                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web application** (`apps/web`)   | Server-rendered pages and the browser UI. It forwards `/api/v1/*` to the API so cookies stay first-party, renews the short-lived access cookie, and tells the API each visitor's address (for rate limits).                           |
| **API** (`apps/api`)               | All business rules and authorisation: authentication, reports and their lifecycle, evidence, comments, moderation, organisations, notifications, administration, health checks and the certificate module. Prefix `/api/v1`.          |
| **Shared contracts**               | `packages/contracts`: response types, limits and the status transition table, so the API enforces and the interface displays the same rules.                                                                                          |
| **Database**                       | PostgreSQL through Prisma. Besides application data it holds the shared rate-limit counters and the email outbox (there is no Redis).                                                                                                 |
| **Storage**                        | Evidence and organisation documents, in S3-compatible storage (`STORAGE_DRIVER=s3`) or a local directory (`STORAGE_DRIVER=local`, development only).                                                                                  |
| **Email**                          | An SMTP server. Messages are queued in the database in the same transaction as the change and sent after commit by a worker.                                                                                                          |
| **External integrations**          | An optional geocoder for address search (`GEOCODER_PROVIDER`), and optional Stellar Horizon access for certificates.                                                                                                                  |
| **Certificate module and gateway** | `apps/api/src/certificates`: creates a pending certificate in the same transaction as the verification, then, after commit, signs and submits a Stellar transaction through a gateway interface (replaceable in tests), and verifies. |

For the module list, trust model, authentication design and email outbox, read [docs/architecture.md](docs/architecture.md).

## Technology stack

- **Language and tooling:** TypeScript, pnpm workspaces, Node.js 22, Prettier, ESLint.
- **Web:** Next.js 16, React 19, Tailwind CSS, MapLibre GL.
- **API:** NestJS 11, Prisma 7, Zod, Argon2, sharp, Nodemailer, the AWS S3 client, Pino logging.
- **Database:** PostgreSQL 17 (the version used by `docker-compose.yml` and CI).
- **Stellar:** the official `@stellar/stellar-sdk`, Testnet only.
- **Testing:** Jest (API and contracts), Playwright with axe accessibility checks (browser tests).
- **Local services:** Docker Compose runs PostgreSQL, SeaweedFS (S3-compatible storage) and Mailpit (email sink).

## Prerequisites

| Requirement                | Notes                                                                                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Node.js 22**             | Pinned by `.nvmrc`. `package.json` allows Node 20.19 or newer, but the Stellar SDK requires 22.12 or newer, so use 22.                                                       |
| **pnpm 11.15.1**           | Pinned by the `packageManager` field. `corepack enable` provides the right version.                                                                                          |
| **Git**                    |                                                                                                                                                                              |
| **Docker with Compose**    | Recommended: it provides every service below with one command. You can instead run your own PostgreSQL 17 (see [Without Docker](#without-docker)).                           |
| **PostgreSQL 17**          | **Mandatory.** The only service the API cannot run without.                                                                                                                  |
| **Object storage**         | Optional in development: set `STORAGE_DRIVER=local` to write evidence to disk. Production uses S3-compatible storage.                                                        |
| **SMTP server**            | Optional to start the app, but registration, email confirmation and password reset send email. Mailpit (from Docker Compose) captures it locally at <http://localhost:8025>. |
| **Geocoder**               | Optional. Set `GEOCODER_PROVIDER=none` to disable address search; the map pin and coordinates still work.                                                                    |
| **Stellar Testnet access** | Optional, and off by default. Needed only for [certificates](#stellar-resolution-certificates).                                                                              |
| **Google Chrome**          | Only for browser tests (Playwright uses it locally; `pnpm --filter @sidewalk/web test:e2e:install` installs Chromium instead).                                               |

## Getting started

```bash
git clone https://github.com/Sidewalk-Works/Sidewalk.git
cd Sidewalk
corepack enable
pnpm setup
pnpm dev
```

`pnpm setup` runs these steps in order, and you can run them yourself instead:

```bash
pnpm env:init                                  # creates .env from .env.example with generated secrets (never overwrites)
pnpm install                                   # installs all workspace dependencies
pnpm infra:up                                  # docker compose up -d --wait: PostgreSQL, S3 storage, Mailpit
pnpm --filter @sidewalk/contracts build        # builds the shared package
pnpm db:generate                               # generates the Prisma client
pnpm db:migrate                                # applies database migrations
pnpm db:seed                                   # loads synthetic development data
```

Open <http://localhost:3000>. The seed creates synthetic accounts such as `admin@sidewalk.test` and `moderator@sidewalk.test`, and prints the full list and a generated password once (or uses `SEED_PASSWORD` if you set it in `.env`). Mail sent by the app appears in Mailpit at <http://localhost:8025>.

### Without Docker

Provide a PostgreSQL 17 server and edit `.env` before migrating:

1. Create the databases `sidewalk`, `sidewalk_test` and `sidewalk_e2e` (see `docker/postgres-init.sql`; the last two are used by tests) with a role that owns them, and set `DATABASE_URL`.
2. Set `STORAGE_DRIVER=local` (and keep `LOCAL_STORAGE_DIR`) if you have no S3-compatible store.
3. Set `SMTP_HOST` and `SMTP_PORT` to a mail server or sink, or accept that emails will fail to send.
4. Run `pnpm env:init`, `pnpm install`, `pnpm --filter @sidewalk/contracts build`, `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed`.

The test commands expect the test databases at the address in `.env.test`.

## Environment configuration

One `.env` file at the repository root feeds the API, Prisma and the web app. `pnpm env:init` creates it from [`.env.example`](.env.example) with a freshly generated `JWT_ACCESS_SECRET` and `OUTBOX_ENCRYPTION_KEYS`. `.env` is ignored by Git: **never commit it or any secret.**

The variables you will most often touch (every variable is documented in `.env.example`):

| Variable                                                                                       | Purpose                                                                         |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                                                 | PostgreSQL connection string (local default uses port `5442`).                  |
| `JWT_ACCESS_SECRET`, `OUTBOX_ENCRYPTION_KEYS`, `INTERNAL_PROXY_SECRET`                         | Secrets, generated by `pnpm env:init`. Required in production.                  |
| `API_PORT`, `API_HOST`, `WEB_ORIGIN`, `API_INTERNAL_URL`, `NEXT_PUBLIC_SITE_URL`               | Where the API and web app listen and reach each other.                          |
| `STORAGE_DRIVER`, `S3_*`, `LOCAL_STORAGE_DIR`                                                  | Evidence storage.                                                               |
| `SMTP_*`, `EMAIL_FROM`, `OUTBOX_WORKER_ENABLED`                                                | Email delivery and whether the worker runs inside the API.                      |
| `GEOCODER_PROVIDER`, `GEOCODER_BASE_URL`, `GEOCODER_CONTACT`                                   | Address search (`nominatim` or `none`).                                         |
| `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION`                                      | Map tiles (the default public OpenStreetMap server is for development only).    |
| `STELLAR_CERTIFICATES_ENABLED`, `STELLAR_NETWORK`, `STELLAR_SECRET_KEY`, `STELLAR_HORIZON_URL` | Optional certificates (off by default; `testnet` is the only accepted network). |
| `SEED_PASSWORD`                                                                                | Optional password for seeded development accounts.                              |

Automated tests use `.env.test` and `.env.e2e`, which contain only non-secret values for disposable databases. In production the API refuses to start with development defaults or missing secrets; see [docs/security.md](docs/security.md).

## Database setup and migrations

Prisma manages the schema (`apps/api/prisma/schema.prisma`) and committed migrations (`apps/api/prisma/migrations`).

| Command               | What it does                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm db:migrate`     | Applies committed migrations (`prisma migrate deploy`). Run it after pulling changes.               |
| `pnpm db:migrate:dev` | Creates a new migration from schema changes (`prisma migrate dev`). Commit the generated migration. |
| `pnpm db:seed`        | Loads synthetic development data. It refuses to run in production.                                  |
| `pnpm db:reset`       | **Wipes the local database**, reapplies migrations and reseeds. For local development only.         |
| `pnpm db:generate`    | Regenerates the Prisma client (`typecheck` and `build` do this too).                                |

CI fails if the Prisma schema and the migrations disagree, so commit a migration with every schema change. Operational procedures (backup and restore, upgrades, key rotation) are in [docs/operations.md](docs/operations.md).

## Running the application locally

```bash
pnpm infra:up      # start PostgreSQL, storage and Mailpit (skip if you run your own)
pnpm dev           # builds contracts, then runs the API and the web app together
```

| Service  | Address                                                   |
| -------- | --------------------------------------------------------- |
| Web app  | <http://localhost:3000>                                   |
| API      | <http://localhost:4000/api/v1> (health: `/api/v1/health`) |
| API docs | <http://localhost:4000/api/docs> (development only)       |
| Mailpit  | <http://localhost:8025>                                   |

To run the pieces separately:

```bash
pnpm --filter @sidewalk/api dev      # API with watch mode
pnpm --filter @sidewalk/web dev      # web app
pnpm worker                          # email worker in its own process
```

By default the API embeds the email worker. To run it separately, set `OUTBOX_WORKER_ENABLED=false` for the API and start `pnpm worker`. Stop the Docker services with `pnpm infra:down`.

For a production-style local run, `pnpm build` builds everything and `pnpm start` runs the compiled API and web app.

## Testing

| Command                                        | What it runs                                                                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                    | Contracts tests and the API test suite (Jest). Needs PostgreSQL running (`pnpm infra:up`).                             |
| `pnpm lint`                                    | ESLint in every workspace.                                                                                             |
| `pnpm typecheck`                               | TypeScript checks for the contracts, API and web app.                                                                  |
| `pnpm format:check`                            | Prettier check (`pnpm format` fixes formatting).                                                                       |
| `pnpm build`                                   | Builds contracts, API and web app.                                                                                     |
| `pnpm --filter @sidewalk/web test:e2e:install` | Installs the Chromium browser for end-to-end tests (once).                                                             |
| `pnpm test:e2e`                                | Playwright browser tests against the real stack (needs `pnpm infra:up`; builds and starts the API and web app itself). |

API tests run against the `sidewalk_test` database, apply every migration from scratch before starting, and never touch your development data. Browser tests use `sidewalk_e2e`. Continuous integration (`.github/workflows/ci.yml`) runs the dependency audit, lint, format check, typecheck, tests, schema drift check, build, browser tests and a backup-and-restore rehearsal.

## API documentation

In development the API serves interactive OpenAPI (Swagger) documentation at <http://localhost:4000/api/docs>; it is disabled in production unless `SWAGGER_ENABLED=true`. All routes live under `/api/v1`. Authentication uses cookies, with CSRF protection on unsafe methods (see [docs/security.md](docs/security.md)). Response and request types are in [`packages/contracts`](packages/contracts).

## Stellar resolution certificates

When Sidewalk staff verify a resolution, Sidewalk can publish a fingerprint of that verification to the Stellar network, so that anyone can check later that the record existed at a given time and was not altered. The feature is optional, disabled by default, and limited to **Stellar Testnet**. Sidewalk works identically when it is off.

> **Guide:** [Stellar resolution certificates](docs/stellar-resolution-certificates.md) has the verified Testnet examples (transaction hashes, digests and certificate text) and a step-by-step way to verify a certificate independently.

### What a certificate proves

It proves that Sidewalk's publisher account submitted that exact digest to Stellar Testnet, and when the ledger accepted it. It does **not** prove on its own that the repair happened, that the photographs are truthful, or that moderation made no mistakes. Testnet is a test network that Stellar resets from time to time, which removes its history.

Only a digest goes on-chain. The text that is hashed holds the report reference, the verification event ID and time, and the SHA-256 hashes of the resolution photographs: no names, contact details, descriptions, locations or images.

### Lifecycle

1. Staff verify a resolution (a different staff member from the one who recorded it, with at least one resolution photograph).
2. In the **same database transaction** as the `RESOLUTION_VERIFIED` event, Sidewalk stores a `PENDING` certificate holding the exact payload text and its digest. There is one certificate per verification event, however often the request or a retry is repeated.
3. **After the transaction commits**, the API builds a Stellar transaction with one native `Manage Data` operation (key `sidewalk.cert.v1`, value the 32-byte SHA-256 digest), signs it with the publisher key, records the transaction hash, and submits it to Horizon. A Stellar outage never fails or undoes the verification.
4. The certificate becomes `CONFIRMED` once the ledger accepts it, or `FAILED` with a safe reason if Stellar rejects it or cannot be reached. A submission that gets no answer stays `PENDING`.
5. Reopening and verifying again creates a new certificate and keeps the earlier one.

The payload is a fixed-order JSON text (schema `sidewalk.resolution-certificate/v1`) so that anyone can reproduce the digest. See [`certificate-payload.ts`](apps/api/src/certificates/certificate-payload.ts).

### Retry and failure behaviour

- The signed transaction hash is stored before submission. A retry first checks whether that transaction already reached the ledger and, if so, confirms it instead of sending again.
- While the stored transaction could still be applied, a retry resends the identical transaction. After a sequence-number conflict it builds a new one (up to three times).
- Staff (moderators and administrators) can retry from the report page (**Retry anchoring**) or with `POST /api/v1/reports/{reference}/certificates/{id}/retry`.
- Submissions are serialised within one API process. Nothing retries in the background; a pending or failed certificate waits for a staff retry.

### Configuration

Set these in your ignored `.env` (names only; the secret must never be committed, logged or put in browser code):

| Variable                       | Meaning                                                                     |
| ------------------------------ | --------------------------------------------------------------------------- |
| `STELLAR_CERTIFICATES_ENABLED` | `true` to enable; defaults to `false`.                                      |
| `STELLAR_NETWORK`              | Must be `testnet` (the only accepted value).                                |
| `STELLAR_SECRET_KEY`           | Secret seed of a dedicated Testnet publisher account. Read only by the API. |
| `STELLAR_HORIZON_URL`          | Horizon server; defaults to `https://horizon-testnet.stellar.org`.          |

### Run it locally

1. Create and fund a Testnet account at <https://lab.stellar.org/account/create> (generate a keypair, then fund it with Friendbot). Use it for nothing else.
2. Put the settings above in `.env`, then run `pnpm db:migrate` and `pnpm dev`.
3. File a report as a resident. As staff, mark it resolved with a note and attach a photograph of the fix. As a **different** staff member, verify the resolution on the report page. The seeded `moderator@sidewalk.test` and `admin@sidewalk.test` accounts can play the two staff roles.
4. The report page shows the certificate as pending, confirmed or failed, with a link to the transaction in Stellar Expert.

### Verify a certificate

In Sidewalk, choose **Verify on Stellar** on the report page, or call the public endpoint `GET /api/v1/reports/{reference}/certificates/{id}/verification`. It fetches the exact stored transaction from Horizon and returns `MATCH`, `MISMATCH`, `UNAVAILABLE` (Stellar could not be asked) or `NOT_ANCHORED`. The list endpoint `GET /api/v1/reports/{reference}/certificates` returns the public certificate data.

To check a certificate yourself, without trusting Sidewalk's answer, hash its `payload` exactly as returned (the SHA-256 must equal `digest`) and compare it with the `manage_data` value of the stored transaction on Horizon. The step-by-step recipe is in the [Stellar resolution certificates guide](docs/stellar-resolution-certificates.md#verify-a-certificate-independently).

The publisher account keeps a single data entry that each certificate overwrites, so check the specific transaction, not the account's current value.

### Verified examples

Two certificates made from synthetic reports ("Synthetic demo: pothole on a test street": no real people, places or data) are confirmed on Stellar Testnet. For example:

| Item                | Value                                                                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transaction         | [`3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515`](https://stellar.expert/explorer/testnet/tx/3b74d3bbb1c0860111e8952cca525918294d5c5e7decd8fe3252e61004a26515) |
| Ledger              | 6348915                                                                                                                                                                           |
| Operation           | one `manage_data`, key `sidewalk.cert.v1`                                                                                                                                         |
| Digest (SHA-256)    | `cebc81238dab1807f395dfe51db113ce296558b1e120dbd4c4fc170e7465a5de`                                                                                                                |
| Publisher (Testnet) | `GAIDB4LXKLYGDKQDKMXMDEAQUREGUQWM6RU3COZQCH55M6J7SXAQUJDZ`                                                                                                                        |

The second example, its certificate text and the steps to check both yourself are in the [Stellar resolution certificates guide](docs/stellar-resolution-certificates.md#verified-synthetic-testnet-examples). Stellar occasionally resets Testnet, so these transactions may eventually disappear from it.

### Limitations

- Several API instances sharing one publisher account can collide on sequence numbers; the transaction is rebuilt up to three times.
- Verification compares against the currently configured publisher key, so certificates from a rotated key report a mismatch.
- Verifications made while the feature was off are not certified afterwards.
- Mainnet is not supported.

Code: [`apps/api/src/certificates`](apps/api/src/certificates) (module, gateway, payload), [`certificate-card.tsx`](apps/web/src/components/report/certificate-card.tsx) (report page card). Tests: [`certificates.spec.ts`](apps/api/test/certificates.spec.ts) uses a fake Stellar gateway, and [`certificate.spec.ts`](apps/web/tests/certificate.spec.ts) checks how the page shows each state.

## Contributing

Contributions are welcome: bug fixes, tests, documentation, accessibility and features that fit the project's trust model.

**Set up** with [Getting started](#getting-started). Use Node 22 and the pnpm version in `package.json`.

**Branches and pull requests**

1. Open or find an issue for anything non-trivial, so the approach can be discussed before you invest time.
2. Branch from the latest `develop` (the default branch). Existing branches are named by purpose, for example `feature/...` or `fix/...`.
3. Keep each pull request focused on one change; do not mix refactoring, dependency upgrades or formatting with a feature.
4. Open the pull request against `develop` and describe what changed and why, and how you tested it.
5. CI must pass before merge: dependency audit, lint, format check, typecheck, tests, schema drift check, build, browser tests and the backup-and-restore rehearsal.

**Coding standards**

- TypeScript throughout. Prettier (`.prettierrc.json`) formats the code; run `pnpm format` before committing and `pnpm lint` to check it.
- Recent history uses short, conventional commit subjects such as `feat:`, `fix:`, `chore:` and `test:`; follow it.
- Shared rules (status transitions, limits, response types) belong in `packages/contracts`, so the API and the web app stay in step.
- Schema changes need a committed Prisma migration (`pnpm db:migrate:dev`); CI fails on drift.
- Public API responses are built from explicit allow-lists. Do not return database rows directly.
- Never commit secrets, `.env` files or real personal data. Seed and test data must be synthetic.
- The web app uses Next.js 16. Follow the Next.js documentation that matches the installed version, as conventions differ between major versions.

**Testing expectations**

- Add or update tests with every behaviour change. API behaviour is tested in `apps/api/test` against a real PostgreSQL; user-facing flows have Playwright tests in `apps/web/tests`.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm format:check` and `pnpm test` before opening a pull request, and `pnpm test:e2e` when you change the web app or a user flow.
- Update the documentation (this README, `docs/`, `.env.example`) when setup or behaviour changes.

**Proposing changes and reporting bugs**

- Propose a change by opening a GitHub issue that describes the problem, who it affects and your suggested approach.
- Report a bug as a GitHub issue with the steps to reproduce, what you expected, what happened, and your environment (Node, pnpm and operating system). Include logs with any secrets removed.
- Do not report suspected security vulnerabilities in a public issue; see [Security](#security).

## Security

Security design (sessions, CSRF, rate limiting, privacy, evidence handling, email, organisation verification) and operator requirements are documented in [docs/security.md](docs/security.md) and [docs/operations.md](docs/operations.md).

- Do not commit secrets. `.env` files are ignored by Git; production refuses to start with development defaults.
- Stellar signing keys are read only by the API, are never sent to the browser, and must be used only for Testnet.
- **Reporting a vulnerability:** private vulnerability reporting is not currently enabled for this repository, and there is no dedicated security contact yet. Please do not publish exploit details in a public issue, pull request or discussion. Instead, contact the maintainers through GitHub and ask for a private reporting channel; share the details only once one has been agreed.

## Project ecosystem

Sidewalk is an independent open-source project. It is developed, demonstrated and extended through several initiatives, which are part of its ecosystem rather than its identity:

- **Stellar Hacks: Full Orbit:** the Stellar resolution certificate integration was built and shown in this programme.
- **Stellar Waves** and **Drips:** programmes through which Sidewalk is being showcased and extended.

## License

Sidewalk is released under the [MIT License](LICENSE).
