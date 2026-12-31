import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AdministratorFactory } from 'test/factories/make-administrator'
import { AttachmentFactory } from 'test/factories/make-attachment'
import { DeliveryPersonFactory } from 'test/factories/make-delivery-person'
import { DistributionCenterFactory } from 'test/factories/make-distribution-center'
import { OrderFactory } from 'test/factories/make-order'
import { ReceiverFactory } from 'test/factories/make-receiver'
import { createTestApp } from 'test/utils/create-test-app'
import { waitFor } from 'test/utils/wait-for'

import { DomainEvents } from '@/core/events/domain-events'
import { Administrator } from '@/domain/logistic/enterprise/entities/administrator'
import { DeliveryPerson } from '@/domain/logistic/enterprise/entities/delivery-person'
import { DistributionCenter } from '@/domain/logistic/enterprise/entities/distribution-center'
import { OrderProps } from '@/domain/logistic/enterprise/entities/order'
import { Receiver } from '@/domain/logistic/enterprise/entities/receiver'
import { PrismaService } from '@/infra/database/prisma/prisma.service'

const UNKNOWN_ID = '11111111-1111-4111-8111-111111111111'

type Method = 'get' | 'post' | 'put' | 'patch'

describe('order rules (e2e)', () => {
	let app: INestApplication
	let prisma: PrismaService
	let signIn: (person: Administrator | DeliveryPerson) => string
	let attachmentFactory: AttachmentFactory
	let distributionCenterFactory: DistributionCenterFactory
	let deliveryPersonFactory: DeliveryPersonFactory
	let orderFactory: OrderFactory
	let receiverFactory: ReceiverFactory

	let administrator: Administrator
	let personOne: DeliveryPerson
	let personTwo: DeliveryPerson
	let receiver: Receiver
	let origin: DistributionCenter
	let destination: DistributionCenter

	beforeAll(async () => {
		const testApp = await createTestApp([
			AdministratorFactory,
			AttachmentFactory,
			DeliveryPersonFactory,
			DistributionCenterFactory,
			OrderFactory,
			ReceiverFactory,
		])

		const { moduleRef } = testApp

		app = testApp.app
		signIn = testApp.signIn
		prisma = moduleRef.get(PrismaService)
		attachmentFactory = moduleRef.get(AttachmentFactory)
		distributionCenterFactory = moduleRef.get(DistributionCenterFactory)
		deliveryPersonFactory = moduleRef.get(DeliveryPersonFactory)
		orderFactory = moduleRef.get(OrderFactory)
		receiverFactory = moduleRef.get(ReceiverFactory)

		administrator = await moduleRef
			.get(AdministratorFactory)
			.makePrismaAdministrator()
		personOne = await deliveryPersonFactory.makeDeliveryPerson()
		personTwo = await deliveryPersonFactory.makeDeliveryPerson()
		receiver = await receiverFactory.makePrismaReceiver()
		origin = await distributionCenterFactory.makePrismaDistributionCenter({
			city: 'Curitiba',
			state: 'PR',
		})
		destination = await distributionCenterFactory.makePrismaDistributionCenter()
	})

	afterAll(() => app.close())

	const makeOrder = async (override: Partial<OrderProps> = {}) => {
		const order = await orderFactory.makePrismaOrder({
			creatorId: administrator.id,
			originLocationId: origin.id,
			currentLocationId: origin.id,
			receiverId: receiver.id,
			...override,
		})

		return order.id.toString()
	}

	const send = (
		person: Administrator | DeliveryPerson,
		method: Method,
		path: string,
		body?: object,
	) => {
		return request(app.getHttpServer())
			[method](path)
			.set('Authorization', signIn(person))
			.send(body)
	}

	it('should give an order to only one of two people picking it up', async () => {
		for (let round = 0; round < 10; round++) {
			const orderId = await makeOrder()
			const path = `/orders/${orderId}/set-status/picked`

			const responses = await Promise.all([
				send(personOne, 'patch', path),
				send(personTwo, 'patch', path),
			])

			const history = await prisma.status.findMany({ where: { orderId } })
			const codes = responses.map(({ statusCode }) => statusCode).sort()

			expect(codes[0]).toBe(204)
			expect([403, 409]).toContain(codes[1])
			expect(history).toHaveLength(1)
		}
	})

	it('should accept an attachment in only one of two deliveries', async () => {
		const attachment = await attachmentFactory.makePrismaAttachment({
			uploaderId: personOne.id,
		})
		const orderIds = await Promise.all(
			[1, 2].map(() => {
				return makeOrder({
					deliveryPersonId: personOne.id,
					currentStatusCode: 'ON_ROUTE',
				})
			}),
		)

		const responses = await Promise.all(
			orderIds.map((orderId) => {
				return send(
					personOne,
					'patch',
					`/orders/${orderId}/set-status/delivered`,
					{
						attachmentId: attachment.id.toString(),
					},
				)
			}),
		)

		const delivered = await prisma.order.count({
			where: { id: { in: orderIds }, currentStatusCode: 'DELIVERED' },
		})

		expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([
			204, 409,
		])
		expect(delivered).toBe(1)
	})

	it('should hide the personal data of the receiver until the order is picked up', async () => {
		const orderId = await makeOrder()
		const area = {
			city: receiver.city,
			state: receiver.state,
			neighborhood: receiver.neighborhood,
		}

		const available = await send(
			personOne,
			'get',
			'/orders/available?city=Curitiba&state=PR',
		)
		const openOrder = await send(personOne, 'get', `/orders/view/${orderId}`)

		expect(available.body.data[0].receiver).toEqual(area)
		expect(openOrder.body.order.receiver).toEqual(area)

		await send(personOne, 'patch', `/orders/${orderId}/set-status/picked`)

		const ownOrder = await send(personOne, 'get', `/orders/view/${orderId}`)
		const otherView = await send(personTwo, 'get', `/orders/view/${orderId}`)

		expect(ownOrder.body.order.receiver.documentNumber).toBe(
			receiver.documentNumber,
		)
		expect(otherView.statusCode).toBe(403)
	})

	it('should not show an order already assigned to another person', async () => {
		const orderId = await makeOrder({ deliveryPersonId: personOne.id })
		const response = await send(personTwo, 'get', `/orders/view/${orderId}`)

		expect(response.statusCode).toBe(403)
	})

	it('should keep the current location when an order loses its delivery person', async () => {
		const orderId = await makeOrder({
			deliveryPersonId: personOne.id,
			currentLocationId: destination.id,
			currentStatusCode: 'TRANSFER_FINISHED',
		})

		const response = await send(
			administrator,
			'patch',
			`/orders/${orderId}/set-delivery-person`,
			{},
		)
		const status = await prisma.status.findFirst({ where: { orderId } })

		expect(response.statusCode).toBe(204)
		expect(status).toMatchObject({
			statusCode: 'AWAITING_PICK_UP',
			currentLocationId: destination.id.toString(),
			creatorId: administrator.id.toString(),
		})
	})

	it('should not reassign an order that was already delivered', async () => {
		const orderId = await makeOrder({
			deliveryPersonId: personOne.id,
			currentStatusCode: 'DELIVERED',
		})

		const response = await send(
			administrator,
			'patch',
			`/orders/${orderId}/set-delivery-person`,
			{ deliveryPersonId: personTwo.id.toString() },
		)

		expect(response.statusCode).toBe(409)
	})

	it('should notify the receiver with the reason of the last attempt', async () => {
		DomainEvents.shouldRun = true

		const orderId = await makeOrder({
			deliveryPersonId: personOne.id,
			currentStatusCode: 'PICKED',
		})
		const path = `/orders/${orderId}/set-status/on-route`

		const expectNotification = (reason: string) => {
			return waitFor(async () => {
				const count = await prisma.notification.count({
					where: {
						title: { contains: orderId },
						content: { contains: reason },
					},
				})

				expect(count).toBe(1)
			})
		}

		await send(personOne, 'patch', path, { details: 'First attempt' })
		await expectNotification('First attempt')
		await send(personOne, 'patch', path, { details: 'Second attempt' })
		await expectNotification('Second attempt')

		DomainEvents.shouldRun = false
	})

	it('should let only the sender and administrators download an attachment', async () => {
		const upload = await request(app.getHttpServer())
			.post('/attachments')
			.set('Authorization', signIn(personOne))
			.attach('file', './test/e2e/sample.jpeg')
		const path = `/attachments/${upload.body.attachmentId}`

		const bySender = await send(personOne, 'get', path)
		const byAdministrator = await send(administrator, 'get', path)
		const byOther = await send(personTwo, 'get', path)

		expect(bySender.statusCode).toBe(200)
		expect(bySender.headers['content-type']).toBe('image/jpeg')
		expect(byAdministrator.body).toEqual(bySender.body)
		expect(byOther.statusCode).toBe(404)
	})

	it('should refuse a file over the limit while it is received', async () => {
		const response = await request(app.getHttpServer())
			.post('/attachments')
			.set('Authorization', signIn(personOne))
			.attach('file', Buffer.alloc(1024 * 1024 * 3), 'big.png')

		expect(response.statusCode).toBe(413)
	})

	it('should not let a delivery person read a notification', async () => {
		const response = await send(
			personOne,
			'patch',
			`/notifications/${UNKNOWN_ID}/read`,
		)

		expect(response.statusCode).toBe(403)
	})

	it('should answer a client error, not 500, to invalid data', async () => {
		const otherReceiver = await receiverFactory.makePrismaReceiver()
		const receiverBody = {
			name: 'John Doe',
			documentNumber: receiver.documentNumber,
			phone: '1',
			email: 'john@example.com',
			address: 'Street',
			city: 'Curitiba',
			state: 'PR',
			neighborhood: 'Center',
			zipCode: '1',
		}
		const personBody = {
			name: 'John Doe',
			documentNumber: administrator.documentNumber,
			email: 'john@example.com',
			password: 'a-password',
			phone: '1',
			city: 'Curitiba',
			state: 'PR',
		}

		const cases: [Method, string, object | undefined, number][] = [
			['post', '/receivers', receiverBody, 409],
			['put', `/receivers/${otherReceiver.id}`, receiverBody, 409],
			['post', '/receivers', { ...receiverBody, email: 'invalid' }, 400],
			['post', '/delivery-people', personBody, 409],
			['post', '/delivery-people', { ...personBody, password: '' }, 400],
			[
				'post',
				'/orders',
				{
					receiverId: UNKNOWN_ID,
					originDistributionCenterId: origin.id.toString(),
				},
				404,
			],
			['get', '/orders/search?currentStatus=INVALID', undefined, 400],
			['get', '/orders/search?page=99999999999999999999', undefined, 400],
		]

		for (const [method, path, body, statusCode] of cases) {
			const response = await send(administrator, method, path, body)

			expect([path, response.statusCode]).toEqual([path, statusCode])
		}
	})
})
