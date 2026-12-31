import { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hash } from 'bcryptjs'
import request from 'supertest'
import { AdministratorFactory } from 'test/factories/make-administrator'
import { DeliveryPersonFactory } from 'test/factories/make-delivery-person'
import { createTestApp } from 'test/utils/create-test-app'

import { Administrator } from '@/domain/logistic/enterprise/entities/administrator'
import { DeliveryPerson } from '@/domain/logistic/enterprise/entities/delivery-person'

const PASSWORD = 'a-password'
const ORDERS_URL = '/orders/available?city=Curitiba&state=PR'

describe('session (e2e)', () => {
	let app: INestApplication
	let jwt: JwtService
	let signIn: (person: Administrator | DeliveryPerson) => string
	let administratorFactory: AdministratorFactory
	let deliveryPersonFactory: DeliveryPersonFactory

	beforeAll(async () => {
		const testApp = await createTestApp([
			AdministratorFactory,
			DeliveryPersonFactory,
		])

		app = testApp.app
		signIn = testApp.signIn
		jwt = testApp.moduleRef.get(JwtService)
		administratorFactory = testApp.moduleRef.get(AdministratorFactory)
		deliveryPersonFactory = testApp.moduleRef.get(DeliveryPersonFactory)
	})

	afterAll(() => app.close())

	const makePerson = async () => {
		return deliveryPersonFactory.makeDeliveryPerson({
			password: await hash(PASSWORD, 8),
		})
	}

	const authenticate = (documentNumber: string, password = PASSWORD) => {
		return request(app.getHttpServer())
			.post('/delivery-people/session')
			.send({ documentNumber, password })
	}

	const getOrders = (authorization: string) => {
		return request(app.getHttpServer())
			.get(ORDERS_URL)
			.set('Authorization', authorization)
	}

	it('should create a session of one day that also works as a cookie', async () => {
		const person = await makePerson()
		const response = await authenticate(person.documentNumber)
		const cookie = response.get('Set-Cookie')?.at(0) ?? ''
		const { iat, exp } = jwt.decode(response.body.access_token)

		expect(exp - iat).toBe(60 * 60 * 24)
		expect(cookie).toContain('Max-Age=86400')
		expect(cookie).toContain('SameSite=Lax')

		const orders = await request(app.getHttpServer())
			.get(ORDERS_URL)
			.set('Cookie', cookie.split(';')[0])

		expect(orders.statusCode).toBe(200)
	})

	it('should clear the cookie when the person signs out', async () => {
		const response = await request(app.getHttpServer()).delete('/session')

		expect(response.statusCode).toBe(204)
		expect(response.get('Set-Cookie')?.at(0)).toContain(
			'Expires=Thu, 01 Jan 1970',
		)
	})

	it.each([
		['the account is deleted', 'delete', '', undefined],
		[
			'the password changes',
			'patch',
			'/set-password',
			{ password: 'another-password' },
		],
	] as const)(
		'should end the open sessions when %s',
		async (_label, method, path, body) => {
			const administrator = await administratorFactory.makePrismaAdministrator()
			const person = await makePerson()
			const { body: session } = await authenticate(person.documentNumber)
			const authorization = `Bearer ${session.access_token}`

			expect((await getOrders(authorization)).statusCode).toBe(200)

			const change = await request(app.getHttpServer())
				[method](`/delivery-people/${person.id}${path}`)
				.set('Authorization', signIn(administrator))
				.send(body)

			expect(change.statusCode).toBe(204)
			expect((await getOrders(authorization)).statusCode).toBe(401)
		},
	)

	it('should refuse a token without the session version', async () => {
		const person = await makePerson()
		const token = jwt.sign({ sub: person.id.toString(), role: person.role })

		expect((await getOrders(`Bearer ${token}`)).statusCode).toBe(401)
	})

	it('should answer the same for a deleted and for an unknown account', async () => {
		const person = await deliveryPersonFactory.makeDeliveryPerson({
			password: await hash(PASSWORD, 8),
			deletedAt: new Date(),
		})

		const deleted = await authenticate(person.documentNumber)
		const unknown = await authenticate('unknown')

		expect(deleted.statusCode).toBe(401)
		expect(deleted.body).toEqual(unknown.body)
	})

	it('should block the account after ten wrong passwords in parallel', async () => {
		const person = await makePerson()

		const responses = await Promise.all(
			Array.from({ length: 15 }, () => {
				return authenticate(person.documentNumber, 'wrong-password')
			}),
		)

		const blocked = responses.filter(({ statusCode }) => statusCode === 429)

		expect(blocked).toHaveLength(5)
		expect((await authenticate(person.documentNumber)).statusCode).toBe(429)
	})

	it('should answer 403 when the role is not allowed', async () => {
		const person = await makePerson()
		const response = await request(app.getHttpServer())
			.get('/receivers/search?query=john')
			.set('Authorization', signIn(person))

		expect(response.statusCode).toBe(403)
	})
})
