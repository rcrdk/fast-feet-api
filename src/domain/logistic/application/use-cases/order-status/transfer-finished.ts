import { Injectable } from '@nestjs/common'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

@Injectable()
export class SetOrderStatusTransferFinishedUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute(request: SetOrderStatusRequest): Promise<SetOrderStatusResponse> {
		return this.setStatus({ ...request, statusCode: 'TRANSFER_FINISHED' })
	}
}
