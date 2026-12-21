# Sidewalk

**A civic reporting platform that helps communities report public issues and follow their progress.**

[Website](https://oursidewalk.vercel.app)

## About

Sidewalk gives residents a shared place to report issues affecting their neighbourhoods, follow updates, and see how reports progress. It supports transparent communication between residents, moderators, and verified organisations.

## Features

- Create, browse, and follow community reports.
- Attach supporting evidence to reports.
- View report status history and progress updates.
- Comments, notifications, and report flags.
- Verified organisation profiles and official responses.
- Moderation tools and independent resolution verification.

## Technology

Next.js · React · NestJS · PostgreSQL · Prisma · S3-compatible object storage · pnpm workspaces

## Getting Started

### Prerequisites

- Node.js (use the version specified by the repository).
- pnpm (use the version specified by the repository).
- Git.
- Docker and Docker Compose, if required by the local development environment.

### Installation

Clone the repository and install its dependencies:

bash

```bash
git clone <repository-url>
cd Sidewalk
corepack enable
```

Then follow the project setup commands:

bash

```bash
pnpm setup
pnpm dev
```

### Environment Configuration

Start with `.env.example` and configure the database, application origins, authentication, object storage, and email settings required by your environment.

**Never commit****`.env`****files, credentials, API keys, or other secrets.**

## Available Commands

| Command         | Description                               |
| --------------- | ----------------------------------------- |
| `pnpm setup`    | Set up the local development environment. |
| `pnpm dev`      | Start the API and web applications.       |
| `pnpm worker`   | Run the background email worker.          |
| `pnpm build`    | Build the applications.                   |
| `pnpm test`     | Run the test suite.                       |
| `pnpm test:e2e` | Run browser end-to-end tests.             |

Check the root and application `package.json` files for the complete, current command list.

## Documentation

See `docs/architecture.md` and the `docs/` directory for project documentation, architecture details, and additional development guidance.

## Contributing

Contributions are welcome. Before opening a pull request:

1. Review the project documentation and existing conventions.
2. Create a branch for your change.
3. Keep changes focused and include tests where appropriate.
4. Run the relevant lint, type-check, test, and build commands.
5. Update documentation when behaviour or setup instructions change.

Please open an issue to discuss significant changes before investing substantial effort.

## Security

Do not report security vulnerabilities in public issues. Contact the project maintainers privately with a description of the issue and steps to reproduce it.

## License

See the repository's `LICENSE` file for the applicable license. If no `LICENSE` file is present, all rights remain with the copyright holder, and reuse is not automatically permitted.
