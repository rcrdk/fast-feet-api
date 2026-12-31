import { Injectable } from '@nestjs/common'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

interface SetOrderStatusOnRouteRequest extends SetOrderStatusRequest {
	details?: string | null
}

@Injectable()
export class SetOrderStatusOnRouteUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute(
		request: SetOrderStatusOnRouteRequest,
	): Promise<SetOrderStatusResponse> {
		return this.setStatus({ ...request, statusCode: 'ON_ROUTE' })
	}
}
