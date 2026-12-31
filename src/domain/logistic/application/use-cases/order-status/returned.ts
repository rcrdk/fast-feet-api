import { Injectable } from '@nestjs/common'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

interface SetOrderStatusReturnedRequest extends SetOrderStatusRequest {
	details?: string | null
}

@Injectable()
export class SetOrderStatusReturnedUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute(
		request: SetOrderStatusReturnedRequest,
	): Promise<SetOrderStatusResponse> {
		return this.setStatus({ ...request, statusCode: 'RETURNED' })
	}
}
