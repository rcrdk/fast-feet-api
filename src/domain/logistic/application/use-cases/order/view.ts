/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'
import { UnauthorizedError } from '@/core/errors/unauthorized-error'
import { UserRoles } from '@/core/repositories/roles'
import { OrderStatusCode } from '@/core/repositories/statuses'
import { OrderDetails } from '@/domain/logistic/enterprise/entities/value-objects/order-details'

import { OrderRepository } from '../../repositories/order.repository'

const OPEN_STATUSES: OrderStatusCode[] = ['POSTED', 'AWAITING_PICK_UP']

interface ViewOrderUseCaseRequest {
	authPersonRole: UserRoles
	authPersonId: string
	orderId: string
}

type ViewOrderUseCaseResponse = Either<
	ResourceNotFoundError | UnauthorizedError,
	{
		order: OrderDetails
		/** False while the person only looks at an order open to pick up. */
		canSeeReceiver: boolean
	}
>

@Injectable()
export class ViewOrderUseCase {
	constructor(private orderRepository: OrderRepository) {}

	async execute({
		orderId,
		authPersonId,
		authPersonRole,
	}: ViewOrderUseCaseRequest): Promise<ViewOrderUseCaseResponse> {
		const order = await this.orderRepository.findByIdWithDetails(orderId)

		if (!order) {
			return left(new ResourceNotFoundError())
		}

		const isAdministrator = authPersonRole === 'ADMINISTRATOR'
		const isFromPerson = authPersonId === order.deliveryPerson?.personId.toString()
		const isOpenToPickUp = !order.deliveryPerson && OPEN_STATUSES.includes(order.currentStatusCode)
		const canSeeReceiver = isAdministrator || isFromPerson

		if (canSeeReceiver || isOpenToPickUp) {
			return right({ order, canSeeReceiver })
		}

		return left(new UnauthorizedError())
	}
}
