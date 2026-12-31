import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'
import { z } from 'zod'

import { SetOrderStatusDeliveredUseCase } from '@/domain/logistic/application/use-cases/order-status/delivered'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { resolveOrderActor } from '@/infra/auth/resolve-order-actor'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { detailsField } from '@/infra/http/schemas/fields'

import { ZodValidationPipe } from '../../pipes/zod-validation.pipe'

const setOrderStatusBodySchema = z.object({
	deliveryPersonId: z.string().uuid().optional(),
	attachmentId: z.string().uuid(),
	details: detailsField.optional(),
})

type SetOrderStatusBodySchema = z.infer<typeof setOrderStatusBodySchema>
const bodyValidationPipe = new ZodValidationPipe(setOrderStatusBodySchema)

@Controller('/orders/:orderId/set-status/delivered')
export class SetOrderStatusDeliveredController {
	constructor(
		private setOrderStatusDelivered: SetOrderStatusDeliveredUseCase,
	) {}

	@Patch()
	@HttpCode(204)
	@Roles('ADMINISTRATOR', 'DELIVERY_PERSON')
	async handle(
		@Param('orderId', ParseUUIDPipe) orderId: string,
		@Body(bodyValidationPipe) body: SetOrderStatusBodySchema,
		@CurrentUser() user: UserPayload,
	) {
		const { deliveryPersonId, attachmentId, details } = body

		const result = await this.setOrderStatusDelivered.execute({
			...resolveOrderActor(user, deliveryPersonId),
			orderId,
			attachmentId,
			details,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
