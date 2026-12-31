# 🚚 Fast Feet API
I developed this project as a challenge about my latest studies of Node at [Rocketseat](https://www.rocketseat.com.br).

## 🚀 Techs and Tools
- [Node.js v22](https://nodejs.org/)
- [NestJS](https://nestjs.com/)
- [Prisma](https://www.prisma.io) / [PostgreSQL](https://www.postgresql.org/)  / [Docker](https://www.docker.com/)
- [Cloudflare R2](https://www.cloudflare.com/pt-br/) + [AWS SDK](https://github.com/aws/aws-sdk-js-v3)
- [Insomnia](https://insomnia.rest/)
- [Vitest](https://vitest.dev/)

## 🖥️ Project
This project was coded to practice the development of an API using NestJS following the patterns of Domain-Driven Design (DDD)/Clean Architecture and SOLID along with other patterns such as factory pattern and repositories pattern. First up, it was created the domain entities and the use cases, along with unit tests. Then, it was created the controllers, e2e tests, value objects, mappers, repositories, presenters, integration with Cloudflare R2.

This is an API of a carrier company where it's possible to manage orders delivering. There's two types of user: the administrator and the delivery person. The administrators can make all CRUD operations on receivers, delivery people, distribution centers and orders. A delivery person is able to pick a product in a distribution center and make the whole delivery of an order, or only a part of it. They can change status of their orders.

In this project it was ensured that all application works by running all test over testing simply with routes on Insomnia. It was applied unit tests and E2E tests. It was used Vitest along with supertest to make requests on tests. It was implemented GitHub Actions to run unit tests on push and E2E tests on pull requests. Prisma was used as ORM and client alongside with PostgreSQL database to manage the data. To make the authentication it was used JWT (JSON Web Token). A session lasts one day, and it ends when the account is deleted or the password changes.

To get started with the flow of the application, use the accounts that the seed creates after the migrations. The administrator is `999.999.999-99`, the delivery person is `666.666.666-66`, and the password of both is `12345678`. Then, you are able to manage users, receivers, distribution centers and orders. You are able to test all routes on Insomnia, with the link below.

## ⚙️ Get started

### 1️⃣ Install dependencies and run the database:
<details>
<summary>Display contents</summary>
	
```shell
npm i
docker compose up -d
```
</details>

### 2️⃣ Generate JWT keys:
<details>
<summary>Display contents</summary>
	
```shell
# Generate RSA256 secret and public keys: (Requires OpenSSL installed)
openssl genpkey -algorithm RSA -out private_key.pem -pkeyopt rsa_keygen_bits:2048
openssl rsa -pubout -in private_key.pem -out public_key.pem

# Convert keys to Base64: (MacOS/Linux)
base64 -i private_key.pem -o private_key.txt
base64 -i public_key.pem -o public_key.txt
```

> [!TIP]
> **Use ChatGPT:**<br />
> 1) Private and public keys: "How to generate RS256 private and public keys on [YOUR OS]"<br />
> 2) Convert generated keys to base64: "How to convert file contents to base64 on [YOUR OS]"

</details>

### 3️⃣ Setup Cloudflare R2 services:
<details>
<summary>Display contents</summary>
	
Create one Cloudflare R2 bucket for development. The tests keep the files in memory.
</details>

### 4️⃣ Set environment variables:
<details>
<summary>Display contents</summary>
	
Create the `.env` files for development and tests. Then fill `.env` with the JWT keys, a cookie secret, and the Cloudflare keys:

```shell
cp .env.example .env
cp .env.test.example .env.test
openssl rand -base64 32 # value for COOKIE_SECRET
```
</details>

### 5️⃣ Create the tables, run tests and start application:
<details>
<summary>Display contents</summary>
	
```shell
npx prisma migrate dev # seeds will run along
npx prisma studio # check on data created
npm run test
npm run test:e2e
npm run start:dev
```
</details>

## 🔗 Routes
[![Run in Insomnia](https://insomnia.rest/images/run.svg)](https://insomnia.rest/run/?label=Fast%20Feet%20API&uri=https://raw.githubusercontent.com/rcrdk/fast-feet-api/main/insomnia.json)

## 📋 Business Rules and Requirements

### Functional Requirements

- [x] This app should have only two kinds of user: admin or delivery person;
- [x] It should be able to authenticate with document number and password;
- [x] It should be able to create other administrators;
- [x] It should be able to make the CRUD of delivery person;
- [x] It should be able to make the CRUD of orders;
- [x] It should be able to make the CRUD of receivers;
- [x] It should be able to make the CRUD of distribution centers;
- [x] It should be able to mark a order as "posted" (available to pick up);
- [x] It should be able to pick up a order;
- [x] It should be able to mark a order as delivered;
- [x] It should be able to mark a order as returned;
- [x] It should be able to fetch orders with closest addresses to the delivery persons place;
- [x] It should be able to change the password of a user;
- [x] It should be able to fetch orders by a user;
- [x] It should be able to notify the receiver on each order status change;

### Business Rules

- [x] Only the admin user can create another admin;
- [x] Only the admin user can make CRUD operations on delivery persons;
- [x] Only the admin user can make CRUD operations on orders;
- [x] Only the admin user can make CRUD operations on receivers;
- [x] Only the admin user can make CRUD operations on distribution centers;
- [x] To mark an order as delivered, a picture or PDF must be sent;
- [x] Only the delivery person who picked up the order, or an admin, can mark it as delivered;
- [x] Only a admin user can change a delivery person password;
- [x] Only a admin user can change delivery person of an order;
- [x] A delivery person can only fetch their own orders;
- [x] An order only follows the allowed steps: it must be picked up first, and it does not change after it is delivered or returned;
- [x] A canceled order can only be marked as returned;
- [x] A delivery person sees the personal data of a receiver only after picking up the order;
- [x] Only the admin user can mark a notification as read;
- [x] It should be used soft deletes on all entities except on orders;

### Non Functional Requirements

- [x] The user password must be encrypted;
- [x] All application data must be persisted on a postgreSQL database;
- [x] All files should be stored on Cloudflare R2 bucket;
- [x] All data listed should be paginated with 20 items by page;
- [x] All data searched should limit its results to 15 items;
- [x] The user must be identified by a JWT (JSON Web Token) valid for one day;
- [x] An account accepts at most 10 password attempts in 15 minutes;

## 📄 License
This repository has no license. Part of the code comes from a [Rocketseat](https://www.rocketseat.com.br/) course, so I cannot license it as a whole. Third-party code, including the files in `.claude/`, keeps its own license: see the [agent-kit credits](.claude/skills/rcrdk-licenses.md).
