import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'
import { z } from 'zod'

import { SetOrderStatusTransferFinishedUseCase } from '@/domain/logistic/application/use-cases/order-status/transfer-finished'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { resolveOrderActor } from '@/infra/auth/resolve-order-actor'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationPipe } from '../../pipes/zod-validation.pipe'

// The body is optional: without it, express leaves it undefined
const setOrderStatusBodySchema = z
	.object({
		deliveryPersonId: z.string().uuid().optional(),
	})
	.default({})

type SetOrderStatusBodySchema = z.infer<typeof setOrderStatusBodySchema>
const bodyValidationPipe = new ZodValidationPipe(setOrderStatusBodySchema)

@Controller('/orders/:orderId/set-status/transfer-finished')
export class SetOrderStatusTransferFinishedController {
	constructor(
		private setOrderStatusTransferFinished: SetOrderStatusTransferFinishedUseCase,
	) {}

	@Patch()
	@HttpCode(204)
	@Roles('ADMINISTRATOR', 'DELIVERY_PERSON')
	async handle(
		@Param('orderId', ParseUUIDPipe) orderId: string,
		@Body(bodyValidationPipe) body: SetOrderStatusBodySchema,
		@CurrentUser() user: UserPayload,
	) {
		const result = await this.setOrderStatusTransferFinished.execute({
			...resolveOrderActor(user, body.deliveryPersonId),
			orderId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
