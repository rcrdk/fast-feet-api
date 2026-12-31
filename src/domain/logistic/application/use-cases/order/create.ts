import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'
import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'

import { Order } from '../../../enterprise/entities/order'
import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { DistributionCenterRepository } from '../../repositories/distribution-center.repository'
import { OrderRepository } from '../../repositories/order.repository'
import { ReceiverRepository } from '../../repositories/receiver.repository'

interface CreateOrderUseCaseRequest {
	creatorId: string
	deliveryPersonId?: string
	receiverId: string
	originDistributionCenterId: string
}

type CreateOrderUseCaseResponse = Either<
	ResourceNotFoundError,
	{
		order: Order
	}
>

@Injectable()
export class CreateOrderUseCase {
	constructor(
		private orderRepository: OrderRepository,
		private receiverRepository: ReceiverRepository,
		private distributionCenterRepository: DistributionCenterRepository,
		private deliveryPersonRepository: DeliveryPersonRepository,
	) {}

	async execute({
		creatorId,
		deliveryPersonId,
		receiverId,
		originDistributionCenterId,
	}: CreateOrderUseCaseRequest): Promise<CreateOrderUseCaseResponse> {
		const [receiver, originLocation, deliveryPerson] = await Promise.all([
			this.receiverRepository.findById(receiverId),
			this.distributionCenterRepository.findById(originDistributionCenterId),
			deliveryPersonId
				? this.deliveryPersonRepository.findById(deliveryPersonId)
				: null,
		])

		const requiredResources = deliveryPersonId
			? [receiver, originLocation, deliveryPerson]
			: [receiver, originLocation]

		const areAllActive = requiredResources.every(
			(resource) => resource && !resource.deletedAt,
		)

		if (!areAllActive) {
			return left(new ResourceNotFoundError())
		}

		const order = Order.create({
			creatorId: new UniqueEntityId(creatorId),
			deliveryPersonId: deliveryPerson?.id ?? null,
			receiverId: new UniqueEntityId(receiverId),
			originLocationId: new UniqueEntityId(originDistributionCenterId),
			currentStatusCode: 'POSTED',
		})

		await this.orderRepository.create(order)

		return right({ order })
	}
}
