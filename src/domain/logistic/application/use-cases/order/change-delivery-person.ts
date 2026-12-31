import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import { OrderAlreadyChangedError } from '../errors/order-already-changed-error'
import { OrderAlreadyFinishedError } from '../errors/order-already-finished-error'

interface ChangeDeliveryPersonUseCaseRequest {
	orderId: string
	deliveryPersonId?: string | null
	authPersonId: string
}

type ChangeDeliveryPersonUseCaseResponse = Either<
	ResourceNotFoundError | OrderAlreadyFinishedError | OrderAlreadyChangedError,
	object
>

@Injectable()
export class ChangeDeliveryPersonUseCase {
	constructor(
		private orderRepository: OrderRepository,
		private deliveryPersonRepository: DeliveryPersonRepository,
	) {}

	async execute({
		orderId,
		deliveryPersonId,
		authPersonId,
	}: ChangeDeliveryPersonUseCaseRequest): Promise<ChangeDeliveryPersonUseCaseResponse> {
		const order = await this.orderRepository.findById(orderId)

		if (!order) {
			return left(new ResourceNotFoundError())
		}

		if (order.isFinished) {
			return left(new OrderAlreadyFinishedError())
		}

		const previousStatusCode = order.currentStatusCode
		const previousDeliveryPersonId = order.deliveryPersonId?.toString() ?? null

		const deliveryPerson = deliveryPersonId
			? await this.deliveryPersonRepository.findById(deliveryPersonId)
			: null

		if (deliveryPersonId && (!deliveryPerson || deliveryPerson.deletedAt)) {
			return left(new ResourceNotFoundError())
		}

		order.deliveryPersonId = deliveryPerson?.id ?? null
		order.changeStatus(deliveryPerson ? 'PICKED' : 'AWAITING_PICK_UP')

		const wasSaved = await this.orderRepository.saveStatus({
			order,
			previousStatusCode,
			previousDeliveryPersonId,
			creatorId: authPersonId,
		})

		if (!wasSaved) {
			return left(new OrderAlreadyChangedError())
		}

		return right({})
	}
}
