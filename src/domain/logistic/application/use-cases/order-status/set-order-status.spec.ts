import { makeAttachment } from 'test/factories/make-attachment'
import { makeDeliveryPerson } from 'test/factories/make-delivery-person'
import { makeOrder } from 'test/factories/make-order'
import { InMemoryAdministratorRepository } from 'test/repositories/in-memory-administrator.repository'
import { InMemoryAttachementsRepository } from 'test/repositories/in-memory-attatchments.repository'
import { InMemoryDeliveryPersonRepository } from 'test/repositories/in-memory-delivery-person.repository'
import { InMemoryDistributionCenterRepository } from 'test/repositories/in-memory-distribution-center.repository'
import { InMemoryOrderRepository } from 'test/repositories/in-memory-order.repository'
import { InMemoryOrderStatusRepository } from 'test/repositories/in-memory-order-status.repository'
import { InMemoryReceiverRepository } from 'test/repositories/in-memory-receiver.repository'

import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'
import { UnauthorizedError } from '@/core/errors/unauthorized-error'

import { AttachmentAlreadyUsedError } from '../errors/attachment-already-used-error'
import { DeliveryPersonRequiredError } from '../errors/delivery-person-required-error'
import { InvalidStatusTransitionError } from '../errors/invalid-status-transition-error'
import { OrderAlreadyChangedError } from '../errors/order-already-changed-error'
import { SetOrderStatusCanceledUseCase } from './canceled'
import { SetOrderStatusDeliveredUseCase } from './delivered'
import { SetOrderStatusPickedUseCase } from './picked'

const ORDER_ID = 'order-01'

describe('rules shared by the order statuses', () => {
	let deliveryPersonRepository: InMemoryDeliveryPersonRepository
	let attachmentsRepository: InMemoryAttachementsRepository
	let orderStatusRepository: InMemoryOrderStatusRepository
	let orderRepository: InMemoryOrderRepository
	let picked: SetOrderStatusPickedUseCase
	let canceled: SetOrderStatusCanceledUseCase
	let delivered: SetOrderStatusDeliveredUseCase

	beforeEach(() => {
		deliveryPersonRepository = new InMemoryDeliveryPersonRepository()
		attachmentsRepository = new InMemoryAttachementsRepository()
		orderStatusRepository = new InMemoryOrderStatusRepository()
		orderRepository = new InMemoryOrderRepository(
			orderStatusRepository,
			new InMemoryDistributionCenterRepository(),
			new InMemoryAdministratorRepository(),
			new InMemoryReceiverRepository(),
			deliveryPersonRepository,
			attachmentsRepository,
		)

		picked = new SetOrderStatusPickedUseCase(
			orderRepository,
			deliveryPersonRepository,
		)
		canceled = new SetOrderStatusCanceledUseCase(
			orderRepository,
			deliveryPersonRepository,
		)
		delivered = new SetOrderStatusDeliveredUseCase(
			orderRepository,
			deliveryPersonRepository,
			attachmentsRepository,
		)

		deliveryPersonRepository.items.push(
			makeDeliveryPerson({}, new UniqueEntityId('dp-01')),
			makeDeliveryPerson(
				{ deletedAt: new Date() },
				new UniqueEntityId('dp-deleted'),
			),
		)
	})

	const addOrder = (override: Parameters<typeof makeOrder>[0] = {}) => {
		orderRepository.items.push(
			makeOrder(override, new UniqueEntityId(ORDER_ID)),
		)
	}

	it('should not let a delivery person cancel an order nobody picked up', async () => {
		addOrder()

		const result = await canceled.execute({
			orderId: ORDER_ID,
			deliveryPersonId: 'dp-01',
			details: 'Any reason',
		})

		expect(result.value).toBeInstanceOf(UnauthorizedError)
	})

	it('should record the administrator who cancels an order without a delivery person', async () => {
		addOrder()

		const result = await canceled.execute({
			orderId: ORDER_ID,
			administratorId: 'admin-01',
			details: 'Any reason',
		})

		expect(result.isRight()).toBe(true)
		expect(orderStatusRepository.items.at(-1)).toMatchObject({
			statusCode: 'CANCELED',
			creatorId: new UniqueEntityId('admin-01'),
		})
	})

	it('should require a delivery person when an administrator picks an order up', async () => {
		addOrder()

		const result = await picked.execute({
			orderId: ORDER_ID,
			administratorId: 'admin-01',
		})

		expect(result.value).toBeInstanceOf(DeliveryPersonRequiredError)
	})

	it('should not give an order to a deleted delivery person', async () => {
		addOrder()

		const result = await picked.execute({
			orderId: ORDER_ID,
			administratorId: 'admin-01',
			deliveryPersonId: 'dp-deleted',
		})

		expect(result.value).toBeInstanceOf(ResourceNotFoundError)
	})

	it('should not change an order that was already delivered', async () => {
		addOrder({
			deliveryPersonId: new UniqueEntityId('dp-01'),
			currentStatusCode: 'DELIVERED',
		})

		const result = await canceled.execute({
			orderId: ORDER_ID,
			deliveryPersonId: 'dp-01',
			details: 'Any reason',
		})

		expect(result.value).toBeInstanceOf(InvalidStatusTransitionError)
	})

	it('should fail when the order changed after it was read', async () => {
		addOrder()
		vi.spyOn(orderRepository, 'saveStatus').mockResolvedValue(false)

		const result = await picked.execute({
			orderId: ORDER_ID,
			deliveryPersonId: 'dp-01',
		})

		expect(result.value).toBeInstanceOf(OrderAlreadyChangedError)
	})

	it.each([
		[
			'sent by someone else',
			{ uploaderId: new UniqueEntityId('dp-02') },
			ResourceNotFoundError,
		],
		['without a sender', {}, ResourceNotFoundError],
		[
			'already used',
			{
				uploaderId: new UniqueEntityId('dp-01'),
				orderStatusId: new UniqueEntityId('status-01'),
			},
			AttachmentAlreadyUsedError,
		],
	])(
		'should not deliver with an attachment %s',
		async (_label, attachment, error) => {
			addOrder({
				deliveryPersonId: new UniqueEntityId('dp-01'),
				currentStatusCode: 'ON_ROUTE',
			})
			attachmentsRepository.items.push(
				makeAttachment(attachment, new UniqueEntityId('file-01')),
			)

			const result = await delivered.execute({
				orderId: ORDER_ID,
				deliveryPersonId: 'dp-01',
				attachmentId: 'file-01',
			})

			expect(result.value).toBeInstanceOf(error)
		},
	)
})
