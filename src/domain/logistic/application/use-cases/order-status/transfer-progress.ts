import { Injectable } from '@nestjs/common'

import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { DistributionCenterRepository } from '../../repositories/distribution-center.repository'
import { OrderRepository } from '../../repositories/order.repository'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

interface SetOrderStatusTransferProgressRequest extends SetOrderStatusRequest {
	nextLocationId: string
}

@Injectable()
export class SetOrderStatusTransferProgressUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
		private distributionCenterRepository: DistributionCenterRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute({
		nextLocationId,
		...request
	}: SetOrderStatusTransferProgressRequest): Promise<SetOrderStatusResponse> {
		return this.setStatus({
			...request,
			statusCode: 'TRANSFER_PROGRESS',
			currentLocationId: nextLocationId,
			validate: () => this.validateLocation(nextLocationId),
		})
	}

	private async validateLocation(locationId: string) {
		const location =
			await this.distributionCenterRepository.findById(locationId)
		const isAvailable = location && !location.deletedAt

		return isAvailable ? null : new ResourceNotFoundError()
	}
}
