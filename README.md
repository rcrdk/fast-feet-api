# 🚚 Fast Feet API

REST API for a delivery company, built with **NestJS** to practice **Domain-Driven Design** and **Clean Architecture**. Administrators manage orders, receivers, delivery people and distribution centers. Delivery people pick up orders and take them to the receiver, alone or in stages.

## ✨ What it does

- **Order tracking:** each status change is recorded, from posting to delivery, with who made it, when and where.
- **Shared deliveries:** an order can pass through distribution centers and change hands on the way.
- **Proof of delivery:** marking an order as delivered requires a picture or a PDF.
- **Notifications:** each status change creates a notification for the receiver. It stays in the database: no e-mail is sent.
- **Private data:** a delivery person only sees the receiver's personal data after picking up the order.

## 🏗️ Architecture

```mermaid
flowchart LR
  Infra["infra<br/>NestJS, Prisma, JWT, R2"] --> App["application<br/>use cases, contracts"]
  App --> Ent["enterprise<br/>entities, events"]
```

Dependencies point inwards: nothing in `src/domain` imports from `src/infra`.

| Folder | What it has |
| --- | --- |
| `src/core` | Base entities, `Either`, shared errors and domain events |
| `src/domain/logistic` | Orders, receivers, delivery people and distribution centers |
| `src/domain/notification` | Notifications, created from order events |
| `src/infra` | Controllers, Prisma repositories, authentication and storage |

## 🔄 Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> POSTED
  POSTED --> PICKED
  PICKED --> TRANSFER_PROGRESS
  TRANSFER_PROGRESS --> TRANSFER_FINISHED
  TRANSFER_FINISHED --> TRANSFER_PROGRESS
  TRANSFER_FINISHED --> ON_ROUTE
  PICKED --> ON_ROUTE
  PICKED --> DELIVERED
  ON_ROUTE --> ON_ROUTE: new attempt
  ON_ROUTE --> DELIVERED
  DELIVERED --> [*]
```

An order that is not finished can also be canceled, and a canceled order can only be returned. After pickup, it can be returned directly. An administrator can also free an order for another delivery person.

## 🧠 Technical decisions

- **Rules live in the entity:** [`Order`](src/domain/logistic/enterprise/entities/order.ts) holds the allowed status changes, so every use case that moves an order follows the same ones.
- **Expected errors are values:** use cases return `Either`, and controllers turn the error side into an HTTP response.
- **Decoupled notifications:** the order emits a domain event, and the notification domain listens to it.
- **No lost updates:** a status is only saved if nobody changed the order first, together with its history.
- **Private by default:** guards are global, so a route needs sign-in unless it is marked as public.
- **Sessions that can be ended:** changing the password or deleting the account ends every open session.

## 🧪 Tests

- **Unit:** 126 tests cover the domain, with in-memory repositories. They run in seconds, without a database.
- **End-to-end:** 89 tests call the routes with a real PostgreSQL database, in a separate schema for each file.

GitHub Actions runs the unit tests on each push and the end-to-end tests on each pull request.

## 🛠 Tech stack

![Node.js](https://img.shields.io/badge/-Node.js-05122A?style=flat&logo=node.js) ![TypeScript](https://img.shields.io/badge/-TypeScript-05122A?style=flat&logo=typescript) ![NestJS](https://img.shields.io/badge/-NestJS-05122A?style=flat&logo=nestjs) ![Prisma](https://img.shields.io/badge/-Prisma-05122A?style=flat&logo=prisma) ![PostgreSQL](https://img.shields.io/badge/-PostgreSQL-05122A?style=flat&logo=postgresql) ![Zod](https://img.shields.io/badge/-Zod-05122A?style=flat&logo=zod) ![JWT](https://img.shields.io/badge/-JWT-05122A?style=flat&logo=jsonwebtokens) ![Passport](https://img.shields.io/badge/-Passport-05122A?style=flat&logo=passport) ![AWS SDK](https://img.shields.io/badge/-AWS%20SDK-05122A?style=flat) ![Cloudflare R2](https://img.shields.io/badge/-Cloudflare%20R2-05122A?style=flat&logo=cloudflare) ![Vitest](https://img.shields.io/badge/-Vitest-05122A?style=flat&logo=vitest) ![Docker](https://img.shields.io/badge/-Docker-05122A?style=flat&logo=docker) ![GitHub Actions](https://img.shields.io/badge/-GitHub%20Actions-05122A?style=flat&logo=githubactions)

## ⚙️ Get started

You need Node.js 22, Docker and OpenSSL.

**1. Install the dependencies and create the `.env` file:**

```shell
npm install
cp .env.example .env
```

**2. Generate the keys.** Paste the three printed values into `.env`:

```shell
openssl genpkey -algorithm RSA -out private_key.pem -pkeyopt rsa_keygen_bits:2048
openssl rsa -pubout -in private_key.pem -out public_key.pem

openssl base64 -A -in private_key.pem # JWT_SECRET_KEY
openssl base64 -A -in public_key.pem  # JWT_PUBLIC_KEY
openssl rand -base64 32               # COOKIE_SECRET
```

To upload pictures and PDFs, also fill in the keys of a [Cloudflare R2](https://developers.cloudflare.com/r2/) bucket. Everything else works without them.

**3. Start the database, create the tables and run the API:**

```shell
docker compose up -d
npx prisma migrate dev
npx prisma db seed # sample data, only once
npm run start:dev
```

The API runs at http://localhost:3333. The sample data has two accounts, both with the password `12345678`:

| Account | Document number | Sign-in route |
| --- | --- | --- |
| Administrator | `999.999.999-99` | `POST /administrators/session` |
| Delivery person | `666.666.666-66` | `POST /delivery-people/session` |

**4. Try the routes** with the Insomnia collection:

[![Run in Insomnia](https://insomnia.rest/images/run.svg)](https://insomnia.rest/run/?label=Fast%20Feet%20API&uri=https://raw.githubusercontent.com/rcrdk/fast-feet-api/main/insomnia.json)

<details>
<summary>Run the tests</summary>

```shell
npm run test

cp .env.test.example .env.test
npm run test:e2e # needs the database running
```

</details>

## 📋 Business rules

<details>
<summary>Permissions</summary>

- There are two kinds of user, administrator and delivery person. Both sign in with a document number and a password.
- Only administrators manage administrators, delivery people, receivers, distribution centers and orders.
- Only administrators can change the password of a delivery person, or who delivers an order.
- Only administrators can mark a notification as read.
- A delivery person only sees their own orders, and the ones available for pickup in a city and state.

</details>

<details>
<summary>Orders</summary>

- An order must be picked up first, and does not change after it is delivered or returned.
- Only the delivery person who picked up the order, or an administrator, can mark it as delivered.
- A delivery needs a picture or a PDF, sent by who delivers the order or by the administrator.
- The receiver gets a notification on each status change.

</details>

<details>
<summary>Data and security</summary>

- Passwords are hashed, and a session lasts one day.
- An account accepts at most 10 password attempts in 15 minutes.
- Lists have 20 items per page by default, and searches return 15. Both accept up to 50.
- Deleted records stay in the database and can be recovered, except orders.
- Files are stored in a Cloudflare R2 bucket.

</details>

## 📄 License and credits

This was a challenge from a [Rocketseat](https://www.rocketseat.com.br/) course.

This repository has no license. Part of the code comes from a [Rocketseat](https://www.rocketseat.com.br/) course, so I cannot license it as a whole. Third-party code, including the files in `.claude/`, keeps its own license: see the [agent-kit credits](.claude/skills/rcrdk-licenses.md).
