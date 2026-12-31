import { Injectable } from '@nestjs/common'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

interface SetOrderStatusCanceledRequest extends SetOrderStatusRequest {
	details?: string | null
}

@Injectable()
export class SetOrderStatusCanceledUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute(
		request: SetOrderStatusCanceledRequest,
	): Promise<SetOrderStatusResponse> {
		return this.setStatus({ ...request, statusCode: 'CANCELED' })
	}
}
