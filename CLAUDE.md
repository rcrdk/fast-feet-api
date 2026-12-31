# fast-feet-api

API for a delivery company, built with NestJS, Prisma, and PostgreSQL.

Project context is in `.claude/rules/project.md`. Shared rules are in `.claude/rules/rcrdk/`.

## Commands

```bash
npm run start:dev   # Dev server
npm run test:ts     # Typecheck
npm run lint        # ESLint and Prettier. Only reports
npm run lint:fix    # Same, and changes files
npm test            # Unit tests
npm run test:e2e    # End-to-end tests. Needs PostgreSQL and DATABASE_URL in .env.test
npm run build       # Production build
```

## Structure

- `src/core`: base classes and shared types
- `src/domain`: entities and use cases
- `src/infra`: HTTP, database, sign-in, and storage
- `prisma`: schema and migrations
- `test`: factories, in-memory repositories, and test setup

## Docs

- [README.md](README.md): business rules and setup
