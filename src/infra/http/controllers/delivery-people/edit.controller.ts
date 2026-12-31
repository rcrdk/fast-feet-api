import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Put,
} from '@nestjs/common'
import { z } from 'zod'

import { EditDeliveryPersonUseCase } from '@/domain/logistic/application/use-cases/delivery-person/edit'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { ZodValidationPipe } from '@/infra/http/pipes/zod-validation.pipe'
import { emailField, requiredText } from '@/infra/http/schemas/fields'

const editAccountBodySchema = z.object({
	name: requiredText,
	documentNumber: requiredText,
	email: emailField,
	phone: requiredText,
	city: requiredText,
	state: requiredText,
})

type EditAccountBodySchema = z.infer<typeof editAccountBodySchema>
const bodyValidationPipe = new ZodValidationPipe(editAccountBodySchema)

@Controller('/delivery-people/:personId')
export class EditDeliveryPersonAccountController {
	constructor(private editDeliveryPerson: EditDeliveryPersonUseCase) {}

	@Put()
	@HttpCode(200)
	@Roles('ADMINISTRATOR')
	async handle(
		@Body(bodyValidationPipe) body: EditAccountBodySchema,
		@Param('personId', ParseUUIDPipe) personId: string,
	) {
		const { name, email, city, state, phone, documentNumber } = body

		const result = await this.editDeliveryPerson.execute({
			personId,
			name,
			email,
			city,
			state,
			phone,
			documentNumber,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
