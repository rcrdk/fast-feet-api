import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { z } from 'zod'

import { CreateReceiverUseCase } from '@/domain/logistic/application/use-cases/receiver/create'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { ZodValidationPipe } from '@/infra/http/pipes/zod-validation.pipe'
import { emailField, requiredText } from '@/infra/http/schemas/fields'

const createReceiverBodySchema = z.object({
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

type CreateReceiverBodySchema = z.infer<typeof createReceiverBodySchema>
const bodyValidationPipe = new ZodValidationPipe(createReceiverBodySchema)

@Controller('/receivers')
export class CreateReceiverController {
	constructor(private createReceiver: CreateReceiverUseCase) {}

	@Post()
	@HttpCode(201)
	@Roles('ADMINISTRATOR')
	async handle(@Body(bodyValidationPipe) body: CreateReceiverBodySchema) {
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

		const result = await this.createReceiver.execute({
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
