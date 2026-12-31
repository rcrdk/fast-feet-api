# Project: fast-feet-api

## Purpose

Public study project from Rocketseat: an API for a delivery company to manage orders, receivers, distribution centers, and delivery people.

## Stack

- **Language**: TypeScript
- **Framework**: NestJS 11
- **Database**: PostgreSQL with Prisma 5
- **Sign-in**: JWT (RS256) through Passport, sent as a cookie or a bearer token
- **Storage**: Cloudflare R2 through the AWS SDK
- **Validation**: Zod 4
- **Tests**: Vitest 4, with supertest for end-to-end tests
- **Package manager**: npm. `.npmrc` pins exact versions
- **GitHub account**: `rcrdk`

## Architecture

- Clean Architecture with domain-driven design. `src/domain/` must not import from `src/infra/`.
- `src/core/`: base entities, `Either`, shared errors, and domain events.
- `src/domain/<logistic|notification>/`: entities in `enterprise/`; use cases and repository contracts in `application/`.
- `src/infra/`: NestJS modules, controllers, presenters, Prisma repositories and mappers, sign-in, and storage.
- Use cases return `Either`.
- Controllers turn the left side into an HTTP error with `toHttpException`.
- `Order.changeStatus` is the only way to change a status, and `canChangeTo` has the allowed steps. `saveStatus` writes the order and its history together, and only if nobody changed the order first.
- The token carries `sessionVersion`. `revokeSessions()` on a person ends every open session.
- `SignInLimiter` limits password attempts per account. It is in memory, for one instance.
- Guards are global: every route needs sign-in unless it has `@Public()`. `@Roles()` limits a route to `ADMINISTRATOR` or `DELIVERY_PERSON`.

## Conventions

- Body fields use the schemas in `src/infra/http/schemas/fields.ts`.
- Indentation uses tabs. ESLint sorts imports.
- Unit tests end in `.spec.ts`, sit beside the use case, and use the in-memory repositories in `test/repositories/`.
- End-to-end tests end in `.e2e-spec.ts` and sit beside the controller.
- Environment variables are declared in `src/infra/env/env.ts`. Update `.env.example` in the same change.

## Domain terms

- **Order**: a package to deliver. Its status history records each step.
- **Receiver**: the person who gets the order.
- **Distribution center**: a place an order leaves from or passes through.
- **Soft delete**: every entity except orders is marked as deleted and kept in the database.

## Quality mode

**Strict** (inferred): it handles sign-in, permissions, uploads, and personal data.

## Security review

Default.

## Local services

- **Services**: PostgreSQL in Docker, container `fast-feet-pg`. Cloudflare R2 is remote
- **Ports**: 3333 for the API, 5432 for PostgreSQL
- **Start**: `docker compose up -d`, then `npm run start:dev`

## Verification

- **Staging**: unknown
- **Logs and metrics**: unknown
- **Claude must not access**: `.env` files, JWT keys, Cloudflare keys
