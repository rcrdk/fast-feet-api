import { AggregateRoot } from '@/core/entities/aggregate-root'
import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { OrderStatusCode } from '@/core/repositories/statuses'
import { Optional } from '@/core/types/optional'

import { OrderStatusChangedEvent } from '../events/order-status-changed-event'

const ALLOWED_TRANSITIONS: Record<OrderStatusCode, OrderStatusCode[]> = {
	POSTED: ['PICKED', 'CANCELED'],
	AWAITING_PICK_UP: ['PICKED', 'CANCELED'],
	PICKED: [
		'TRANSFER_PROGRESS',
		'ON_ROUTE',
		'DELIVERED',
		'RETURNED',
		'CANCELED',
	],
	TRANSFER_PROGRESS: ['TRANSFER_FINISHED', 'RETURNED', 'CANCELED'],
	TRANSFER_FINISHED: ['TRANSFER_PROGRESS', 'ON_ROUTE', 'RETURNED', 'CANCELED'],
	// Another delivery attempt repeats "ON_ROUTE"
	ON_ROUTE: ['ON_ROUTE', 'DELIVERED', 'RETURNED', 'CANCELED'],
	// A canceled package still has to go back to where it came from
	CANCELED: ['RETURNED'],
	DELIVERED: [],
	RETURNED: [],
}

const FINISHED_STATUSES: OrderStatusCode[] = [
	'DELIVERED',
	'CANCELED',
	'RETURNED',
]

export interface OrderProps {
	creatorId: UniqueEntityId
	deliveryPersonId?: UniqueEntityId | null
	originLocationId: UniqueEntityId
	currentLocationId: UniqueEntityId
	receiverId: UniqueEntityId
	postedAt: Date
	updatedAt: Date
	currentStatusCode: OrderStatusCode
}

export class Order extends AggregateRoot<OrderProps> {
	get creatorId() {
		return this.props.creatorId
	}

	get deliveryPersonId() {
		return this.props.deliveryPersonId
	}

	set deliveryPersonId(deliveryPersonId: UniqueEntityId | null | undefined) {
		this.props.deliveryPersonId = deliveryPersonId ?? null
		this.touch()
	}

	get originLocationId() {
		return this.props.originLocationId
	}

	get currentLocationId() {
		return this.props.currentLocationId
	}

	set currentLocationId(currentLocationId: UniqueEntityId) {
		this.props.currentLocationId = currentLocationId ?? null
		this.touch()
	}

	get receiverId() {
		return this.props.receiverId
	}

	get updatedAt() {
		return this.props.updatedAt
	}

	get postedAt() {
		return this.props.postedAt
	}

	get currentStatusCode() {
		return this.props.currentStatusCode
	}

	get isFinished() {
		return FINISHED_STATUSES.includes(this.props.currentStatusCode)
	}

	canChangeTo(statusCode: OrderStatusCode) {
		return ALLOWED_TRANSITIONS[this.props.currentStatusCode].includes(
			statusCode,
		)
	}

	changeStatus(statusCode: OrderStatusCode) {
		if (statusCode === 'RETURNED') {
			this.props.currentLocationId = this.props.originLocationId
		}

		this.props.currentStatusCode = statusCode
		this.touch()
		this.addDomainEvent(new OrderStatusChangedEvent(this))
	}

	private touch() {
		this.props.updatedAt = new Date()
	}

	static create(
		props: Optional<OrderProps, 'postedAt' | 'updatedAt' | 'currentLocationId'>,
		id?: UniqueEntityId,
	) {
		const order = new Order(
			{
				...props,
				currentLocationId: props.currentLocationId ?? props.originLocationId,
				currentStatusCode: props.currentStatusCode ?? 'POSTED',
				postedAt: props.postedAt ?? new Date(),
				updatedAt: props.updatedAt ?? props.postedAt ?? new Date(),
			},
			id,
		)

		// An id means the order was loaded from the database, so nothing changed
		if (!id) {
			order.addDomainEvent(new OrderStatusChangedEvent(order))
		}

		return order
	}
}
