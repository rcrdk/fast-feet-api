import { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { AdministratorFactory } from 'test/factories/make-administrator'
import { AttachmentFactory } from 'test/factories/make-attachment'
import { DeliveryPersonFactory } from 'test/factories/make-delivery-person'
import { DistributionCenterFactory } from 'test/factories/make-distribution-center'
import { OrderFactory } from 'test/factories/make-order'
import { ReceiverFactory } from 'test/factories/make-receiver'

import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { OrderStatusCode } from '@/core/repositories/statuses'
import { AppModule } from '@/infra/app.module'
import { DatabaseModule } from '@/infra/database/database.module'
import { PrismaService } from '@/infra/database/prisma/prisma.service'

const STATUS_ROUTES = [
	{ route: 'picked', from: 'POSTED', statusCode: 'PICKED' },
	{
		route: 'transfer-progress',
		from: 'PICKED',
		statusCode: 'TRANSFER_PROGRESS',
	},
	{
		route: 'transfer-finished',
		from: 'TRANSFER_PROGRESS',
		statusCode: 'TRANSFER_FINISHED',
	},
	{ route: 'on-route', from: 'PICKED', statusCode: 'ON_ROUTE' },
	{ route: 'delivered', from: 'ON_ROUTE', statusCode: 'DELIVERED' },
	{ route: 'returned', from: 'ON_ROUTE', statusCode: 'RETURNED' },
	{ route: 'canceled', from: 'PICKED', statusCode: 'CANCELED' },
] as const

describe('set order status ownership (e2e)', () => {
	let app: INestApplication
	let administratorFactory: AdministratorFactory
	let receiverFactory: ReceiverFactory
	let distributionCenterFactory: DistributionCenterFactory
	let deliveryPersonFactory: DeliveryPersonFactory
	let orderFactory: OrderFactory
	let attachmentFactory: AttachmentFactory
	let prisma: PrismaService
	let jwt: JwtService

	beforeAll(async () => {
		const moduleRef = await Test.createTestingModule({
			imports: [AppModule, DatabaseModule],
			providers: [
				OrderFactory,
				AdministratorFactory,
				ReceiverFactory,
				DistributionCenterFactory,
				DeliveryPersonFactory,
				AttachmentFactory,
			],
		}).compile()

		app = moduleRef.createNestApplication()

		administratorFactory = moduleRef.get(AdministratorFactory)
		receiverFactory = moduleRef.get(ReceiverFactory)
		distributionCenterFactory = moduleRef.get(DistributionCenterFactory)
		deliveryPersonFactory = moduleRef.get(DeliveryPersonFactory)
		orderFactory = moduleRef.get(OrderFactory)
		attachmentFactory = moduleRef.get(AttachmentFactory)

		prisma = moduleRef.get(PrismaService)
		jwt = moduleRef.get(JwtService)

		await app.init()
	})

	afterAll(async () => {
		await app.close()
	})

	async function makeScenario(options: {
		isAssigned: boolean
		from: OrderStatusCode
	}) {
		const administrator = await administratorFactory.makePrismaAdministrator()
		const receiver = await receiverFactory.makePrismaReceiver()
		const distributionCenter =
			await distributionCenterFactory.makePrismaDistributionCenter()
		const owner = await deliveryPersonFactory.makeDeliveryPerson()
		const otherPerson = await deliveryPersonFactory.makeDeliveryPerson()
		const attachment = await attachmentFactory.makePrismaAttachment({
			uploaderId: owner.id,
		})

		const order = await orderFactory.makePrismaOrder({
			creatorId: administrator.id,
			originLocationId: distributionCenter.id,
			currentLocationId: distributionCenter.id,
			receiverId: receiver.id,
			deliveryPersonId: options.isAssigned
				? new UniqueEntityId(owner.id.toString())
				: null,
			currentStatusCode: options.isAssigned ? options.from : 'POSTED',
		})

		return {
			administrator,
			owner,
			otherPerson,
			orderId: order.id.toString(),
			body: {
				deliveryPersonId: owner.id.toString(),
				nextLocationId: distributionCenter.id.toString(),
				attachmentId: attachment.id.toString(),
				details: 'Lorem ipsum dolor sit amet!',
			},
		}
	}

	function signToken(user: { id: UniqueEntityId; role: string }) {
		return jwt.sign({
			role: user.role,
			sub: user.id.toString(),
			sessionVersion: 0,
		})
	}

	describe.each(STATUS_ROUTES)('$route', ({ route, from, statusCode }) => {
		it.each([{ isAssigned: true }, { isAssigned: false }])(
			'should not let a delivery person act as another one (assigned: $isAssigned)',
			async ({ isAssigned }) => {
				const { owner, otherPerson, orderId, body } = await makeScenario({
					isAssigned,
					from,
				})

				const response = await request(app.getHttpServer())
					.patch(`/orders/${orderId}/set-status/${route}`)
					.set('Authorization', `Bearer ${signToken(otherPerson)}`)
					.send(body)

				const order = await prisma.order.findUnique({ where: { id: orderId } })

				expect(response.statusCode).toEqual(403)
				expect(order).toMatchObject({
					currentStatusCode: isAssigned ? from : 'POSTED',
					deliveryPersonId: isAssigned ? owner.id.toString() : null,
				})
			},
		)

		it('should let an administrator act for the delivery person', async () => {
			const { administrator, owner, orderId, body } = await makeScenario({
				isAssigned: true,
				from,
			})

			const response = await request(app.getHttpServer())
				.patch(`/orders/${orderId}/set-status/${route}`)
				.set('Authorization', `Bearer ${signToken(administrator)}`)
				.send(body)

			const order = await prisma.order.findUnique({ where: { id: orderId } })

			expect(response.statusCode).toEqual(204)
			expect(order).toMatchObject({
				currentStatusCode: statusCode,
				deliveryPersonId: owner.id.toString(),
			})
		})

		it('should let a delivery person update an order without sending an id', async () => {
			const { owner, orderId, body } = await makeScenario({
				isAssigned: true,
				from,
			})

			const response = await request(app.getHttpServer())
				.patch(`/orders/${orderId}/set-status/${route}`)
				.set('Authorization', `Bearer ${signToken(owner)}`)
				.send({ ...body, deliveryPersonId: undefined })

			expect(response.statusCode).toEqual(204)
		})
	})
})
