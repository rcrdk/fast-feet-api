import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'
import { z } from 'zod'

import { SetOrderStatusTransferProgressUseCase } from '@/domain/logistic/application/use-cases/order-status/transfer-progress'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { resolveOrderActor } from '@/infra/auth/resolve-order-actor'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationPipe } from '../../pipes/zod-validation.pipe'

const setOrderStatusBodySchema = z.object({
	deliveryPersonId: z.string().uuid().optional(),
	nextLocationId: z.string().uuid(),
})

type SetOrderStatusBodySchema = z.infer<typeof setOrderStatusBodySchema>
const bodyValidationPipe = new ZodValidationPipe(setOrderStatusBodySchema)

@Controller('/orders/:orderId/set-status/transfer-progress')
export class SetOrderStatusTransferProgressController {
	constructor(
		private setOrderStatusTransferProgress: SetOrderStatusTransferProgressUseCase,
	) {}

	@Patch()
	@HttpCode(204)
	@Roles('ADMINISTRATOR', 'DELIVERY_PERSON')
	async handle(
		@Param('orderId', ParseUUIDPipe) orderId: string,
		@Body(bodyValidationPipe) body: SetOrderStatusBodySchema,
		@CurrentUser() user: UserPayload,
	) {
		const { deliveryPersonId, nextLocationId } = body

		const result = await this.setOrderStatusTransferProgress.execute({
			...resolveOrderActor(user, deliveryPersonId),
			nextLocationId,
			orderId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
