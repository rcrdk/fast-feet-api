import { AvailableOrderItem } from '@/domain/logistic/enterprise/entities/value-objects/available-order-item'

import { ReceiverAreaPresenter } from './receiver-area.presenter'

export class AvailableOrderItemPresenter {
	static toHttp(details: AvailableOrderItem) {
		return {
			orderId: details.orderId.toString(),
			postedAt: details.postedAt,
			updatedAt: details.updatedAt,
			currentStatus: details.currentStatusCode,
			creatorName: details.creator.name,
			currentLocation: {
				currentLocationId: details.currentLocation.currentLocationId.toString(),
				name: details.currentLocation.name,
				city: details.currentLocation.city,
				state: details.currentLocation.state,
			},
			receiver: ReceiverAreaPresenter.toHttp(details.receiver),
		}
	}
}
