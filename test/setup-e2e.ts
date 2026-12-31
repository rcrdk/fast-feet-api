import { execSync } from 'node:child_process'
import { generateKeyPairSync, randomUUID } from 'node:crypto'

import { PrismaClient } from '@prisma/client'
import { config } from 'dotenv'

import { DomainEvents } from '@/core/events/domain-events'

config({ path: ['.env.test', '.env'] })

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
	modulusLength: 2048,
	privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
	publicKeyEncoding: { type: 'spki', format: 'pem' },
})

// Made for each run, so the tests never use real keys or a real bucket
Object.assign(process.env, {
	JWT_SECRET_KEY: Buffer.from(privateKey).toString('base64'),
	JWT_PUBLIC_KEY: Buffer.from(publicKey).toString('base64'),
	COOKIE_SECRET: randomUUID(),
	CLOUDFLARE_ACCOUNT_ID: 'test',
	AWS_BUCKET: 'test',
	AWS_ACCESS_KEY: 'test',
	AWS_SECRET_KEY: 'test',
})

const schema = randomUUID()

function generateUniqueDatabaseURL() {
	if (!process.env.DATABASE_URL) {
		throw new Error('Missing DATABASE_URL enviroment variable')
	}

	const url = new URL(process.env.DATABASE_URL)
	url.searchParams.set('schema', schema)

	return url.toString()
}

process.env.DATABASE_URL = generateUniqueDatabaseURL()

const prisma = new PrismaClient()

beforeAll(async () => {
	DomainEvents.shouldRun = false

	execSync('npx prisma migrate deploy')
})

afterAll(async () => {
	await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)
	await prisma.$disconnect()
})
