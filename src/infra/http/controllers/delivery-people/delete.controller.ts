import {
	Controller,
	Delete,
	HttpCode,
	Param,
	ParseUUIDPipe,
} from '@nestjs/common'

import { DeleteDeliveryPersonUseCase } from '@/domain/logistic/application/use-cases/delivery-person/delete'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

@Controller('/delivery-people/:personId')
export class DeleteDeliveryPersonAccountController {
	constructor(private deleteDeliveryPerson: DeleteDeliveryPersonUseCase) {}

	@Delete()
	@HttpCode(204)
	@Roles('ADMINISTRATOR')
	async handle(@Param('personId', ParseUUIDPipe) personId: string) {
		const result = await this.deleteDeliveryPerson.execute({
			personId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
