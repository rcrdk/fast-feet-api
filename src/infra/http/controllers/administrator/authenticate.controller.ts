import { Body, Controller, HttpCode, Post, Res, UsePipes } from '@nestjs/common'
import { Response } from 'express'
import { z } from 'zod'

import { AuthenticateAdministratorUseCase } from '@/domain/logistic/application/use-cases/administrator/authenticate'
import { Public } from '@/infra/auth/public.decorator'
import { setSessionCookie } from '@/infra/auth/session'
import { SignInLimiter } from '@/infra/auth/sign-in-limiter'
import { toHttpException } from '@/infra/http/errors/to-http-exception'
import { ZodValidationPipe } from '@/infra/http/pipes/zod-validation.pipe'
import { requiredText } from '@/infra/http/schemas/fields'

const authenticateBodySchema = z.object({
	documentNumber: requiredText,
	password: z.string(),
})

type AuthenticateBodySchema = z.infer<typeof authenticateBodySchema>

@Controller('/administrators/session')
@Public()
export class AuthenticateAdministratorController {
	constructor(
		private authenticateAdministrator: AuthenticateAdministratorUseCase,
		private signInLimiter: SignInLimiter,
	) {}

	@Post()
	@HttpCode(201)
	@UsePipes(new ZodValidationPipe(authenticateBodySchema))
	async handle(
		@Body() body: AuthenticateBodySchema,
		@Res({ passthrough: true }) res: Response,
	) {
		const { documentNumber, password } = body

		this.signInLimiter.consume('ADMINISTRATOR', documentNumber)

		const result = await this.authenticateAdministrator.execute({
			documentNumber,
			password,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		this.signInLimiter.reset('ADMINISTRATOR', documentNumber)

		const { accessToken } = result.value

		setSessionCookie(res, accessToken)

		return { access_token: accessToken }
	}
}
