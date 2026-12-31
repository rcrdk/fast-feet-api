import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'
import { z } from 'zod'

import { ChangeDeliveryPersonUseCase } from '@/domain/logistic/application/use-cases/order/change-delivery-person'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationPipe } from '../../pipes/zod-validation.pipe'

const changeDeliveryPersonBodySchema = z.object({
	deliveryPersonId: z.string().uuid().optional(),
})

type ChangeDeliveryPersonBodySchema = z.infer<
	typeof changeDeliveryPersonBodySchema
>
const bodyValidationPipe = new ZodValidationPipe(changeDeliveryPersonBodySchema)

@Controller('/orders/:orderId/set-delivery-person')
export class ChangeDeliveryPersonController {
	constructor(private changeDeliveryPerson: ChangeDeliveryPersonUseCase) {}

	@Patch()
	@HttpCode(204)
	@Roles('ADMINISTRATOR')
	async handle(
		@CurrentUser() user: UserPayload,
		@Param('orderId', ParseUUIDPipe) orderId: string,
		@Body(bodyValidationPipe) body: ChangeDeliveryPersonBodySchema,
	) {
		const result = await this.changeDeliveryPerson.execute({
			authPersonId: user.sub,
			deliveryPersonId: body.deliveryPersonId ?? null,
			orderId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
