import { Either, left, right } from '@/core/either'
import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'
import { UnauthorizedError } from '@/core/errors/unauthorized-error'
import { OrderStatusCode } from '@/core/repositories/statuses'

import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import { AttachmentAlreadyUsedError } from '../errors/attachment-already-used-error'
import { DeliveryPersonRequiredError } from '../errors/delivery-person-required-error'
import { InvalidStatusTransitionError } from '../errors/invalid-status-transition-error'
import { OrderAlreadyChangedError } from '../errors/order-already-changed-error'

export type SetOrderStatusError =
	| ResourceNotFoundError
	| UnauthorizedError
	| DeliveryPersonRequiredError
	| InvalidStatusTransitionError
	| OrderAlreadyChangedError
	| AttachmentAlreadyUsedError

export interface SetOrderStatusRequest {
	orderId: string
	/** Who has the order. Only an administrator can leave it out. */
	deliveryPersonId?: string
	/** Set when an administrator acts for the delivery person. */
	administratorId?: string
}

interface SetOrderStatusParams extends SetOrderStatusRequest {
	statusCode: OrderStatusCode
	currentLocationId?: string
	details?: string | null
	attachmentId?: string
	/** Extra rule of one status, checked after the rules shared by all. */
	validate?: (
		deliveryPersonId: string | null,
	) => Promise<SetOrderStatusError | null>
}

export type SetOrderStatusResponse = Either<SetOrderStatusError, object>

/** Rules shared by the use cases that move an order to another status. */
export abstract class SetOrderStatus {
	constructor(
		protected orderRepository: OrderRepository,
		protected deliveryPersonRepository: DeliveryPersonRepository,
	) {}

	protected async setStatus({
		orderId,
		administratorId,
		deliveryPersonId: requestedPersonId,
		statusCode,
		currentLocationId,
		details = null,
		attachmentId,
		validate,
	}: SetOrderStatusParams): Promise<SetOrderStatusResponse> {
		const order = await this.orderRepository.findById(orderId)

		if (!order) {
			return left(new ResourceNotFoundError())
		}

		const previousStatusCode = order.currentStatusCode
		const previousPersonId = order.deliveryPersonId?.toString() ?? null
		const deliveryPersonId = requestedPersonId ?? previousPersonId

		const isAnotherPersonOrder =
			previousPersonId !== null && deliveryPersonId !== previousPersonId

		if (isAnotherPersonOrder) {
			return left(new UnauthorizedError())
		}

		if (!order.canChangeTo(statusCode)) {
			return left(
				new InvalidStatusTransitionError(previousStatusCode, statusCode),
			)
		}

		const isUnassigned = previousPersonId === null

		if (isUnassigned && statusCode === 'PICKED') {
			if (!deliveryPersonId) {
				return left(new DeliveryPersonRequiredError())
			}

			const deliveryPerson =
				await this.deliveryPersonRepository.findById(deliveryPersonId)

			if (!deliveryPerson || deliveryPerson.deletedAt) {
				return left(new ResourceNotFoundError())
			}

			order.deliveryPersonId = deliveryPerson.id
		}

		// Until someone picks the order up, only an administrator can cancel it
		if (isUnassigned && statusCode !== 'PICKED' && !administratorId) {
			return left(new UnauthorizedError())
		}

		const validationError = await validate?.(previousPersonId)

		if (validationError) {
			return left(validationError)
		}

		if (currentLocationId) {
			order.currentLocationId = new UniqueEntityId(currentLocationId)
		}

		order.changeStatus(statusCode)

		const wasSaved = await this.orderRepository.saveStatus({
			order,
			previousStatusCode,
			previousDeliveryPersonId: previousPersonId,
			creatorId: administratorId ?? order.deliveryPersonId!.toString(),
			details,
			attachmentId,
		})

		if (!wasSaved) {
			return left(new OrderAlreadyChangedError())
		}

		return right({})
	}
}
