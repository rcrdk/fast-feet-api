import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { z } from 'zod'

import { RegisterAdministratorUseCase } from '@/domain/logistic/application/use-cases/administrator/register'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { ZodValidationPipe } from '@/infra/http/pipes/zod-validation.pipe'
import {
	emailField,
	newPassword,
	requiredText,
} from '@/infra/http/schemas/fields'

const createAccountBodySchema = z.object({
	name: requiredText,
	documentNumber: requiredText,
	email: emailField,
	password: newPassword,
	phone: requiredText,
	city: requiredText,
	state: requiredText,
})

type CreateAccountBodySchema = z.infer<typeof createAccountBodySchema>
const bodyValidationPipe = new ZodValidationPipe(createAccountBodySchema)

@Controller('/administrators')
export class RegisterAdministratorAccountController {
	constructor(private registerAdministrator: RegisterAdministratorUseCase) {}

	@Post()
	@HttpCode(201)
	@Roles('ADMINISTRATOR')
	async handle(@Body(bodyValidationPipe) body: CreateAccountBodySchema) {
		const { name, email, password, city, state, phone, documentNumber } = body

		const result = await this.registerAdministrator.execute({
			name,
			email,
			password,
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
