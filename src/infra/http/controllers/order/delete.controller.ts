import {
	Controller,
	Delete,
	HttpCode,
	Param,
	ParseUUIDPipe,
} from '@nestjs/common'

import { DeleteOrderUseCase } from '@/domain/logistic/application/use-cases/order/delete'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

@Controller('/orders/:orderId')
export class DeleteOrderController {
	constructor(private deleteOrder: DeleteOrderUseCase) {}

	@Delete()
	@HttpCode(204)
	@Roles('ADMINISTRATOR')
	async handle(@Param('orderId', ParseUUIDPipe) orderId: string) {
		const result = await this.deleteOrder.execute({
			orderId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
