import { Injectable } from '@nestjs/common'

import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'

import { AttachmentsRepository } from '../../repositories/attachments.repository'
import { DeliveryPersonRepository } from '../../repositories/delivery-person.repository'
import { OrderRepository } from '../../repositories/order.repository'
import { AttachmentAlreadyUsedError } from '../errors/attachment-already-used-error'
import {
	SetOrderStatus,
	SetOrderStatusRequest,
	SetOrderStatusResponse,
} from './set-order-status'

interface SetOrderStatusDeliveredRequest extends SetOrderStatusRequest {
	attachmentId: string
	details?: string | null
}

interface ValidateAttachmentParams {
	attachmentId: string
	administratorId?: string
	deliveryPersonId: string | null
}

@Injectable()
export class SetOrderStatusDeliveredUseCase extends SetOrderStatus {
	constructor(
		orderRepository: OrderRepository,
		deliveryPersonRepository: DeliveryPersonRepository,
		private attachmentsRepository: AttachmentsRepository,
	) {
		super(orderRepository, deliveryPersonRepository)
	}

	execute(
		request: SetOrderStatusDeliveredRequest,
	): Promise<SetOrderStatusResponse> {
		return this.setStatus({
			...request,
			statusCode: 'DELIVERED',
			validate: (deliveryPersonId) => {
				return this.validateAttachment({ ...request, deliveryPersonId })
			},
		})
	}

	private async validateAttachment({
		attachmentId,
		administratorId,
		deliveryPersonId,
	}: ValidateAttachmentParams) {
		const attachment = await this.attachmentsRepository.findById(attachmentId)
		const uploaderId = attachment?.uploaderId?.toString()
		const isFromSender =
			uploaderId !== undefined &&
			(uploaderId === administratorId || uploaderId === deliveryPersonId)

		// The same answer for both cases, so nobody learns which ids exist
		if (!attachment || !isFromSender) {
			return new ResourceNotFoundError()
		}

		return attachment.orderStatusId ? new AttachmentAlreadyUsedError() : null
	}
}
