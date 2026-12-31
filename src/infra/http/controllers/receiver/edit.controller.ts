import {
	Body,
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Put,
} from '@nestjs/common'
import { z } from 'zod'

import { EditReceiverUseCase } from '@/domain/logistic/application/use-cases/receiver/edit'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { ZodValidationPipe } from '@/infra/http/pipes/zod-validation.pipe'
import { emailField, requiredText } from '@/infra/http/schemas/fields'

const editReceiverBodySchema = z.object({
	name: requiredText,
	documentNumber: requiredText,
	phone: requiredText,
	email: emailField,
	address: requiredText,
	city: requiredText,
	state: requiredText,
	neighborhood: requiredText,
	zipCode: requiredText,
	reference: requiredText.optional(),
})

type EditReceiverBodySchema = z.infer<typeof editReceiverBodySchema>
const bodyValidationPipe = new ZodValidationPipe(editReceiverBodySchema)

@Controller('/receivers/:receiverId')
export class EditReceiverController {
	constructor(private editReceiver: EditReceiverUseCase) {}

	@Put()
	@HttpCode(200)
	@Roles('ADMINISTRATOR')
	async handle(
		@Body(bodyValidationPipe) body: EditReceiverBodySchema,
		@Param('receiverId', ParseUUIDPipe) receiverId: string,
	) {
		const {
			name,
			documentNumber,
			phone,
			email,
			address,
			city,
			state,
			neighborhood,
			zipCode,
			reference,
		} = body

		const result = await this.editReceiver.execute({
			personId: receiverId,
			name,
			documentNumber,
			phone,
			email,
			address,
			city,
			state,
			neighborhood,
			zipCode,
			reference,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
