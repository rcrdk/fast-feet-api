import { Controller, Get, HttpCode, Query } from '@nestjs/common'

import { SearchReceiversUseCase } from '@/domain/logistic/application/use-cases/receiver/search'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationLimitPipe } from '../../pipes/zod-validation-limit.pipe'
import { ZodValidationQueryPipe } from '../../pipes/zod-validation-query.pipe'
import { ReceiverDetailsPresenter } from '../../presenters/receiver.presenter'

@Controller('/receivers/search')
export class SearchReceiversController {
	constructor(private searchReceivers: SearchReceiversUseCase) {}

	@Get()
	@HttpCode(200)
	@Roles('ADMINISTRATOR')
	async handle(
		@Query('query', ZodValidationQueryPipe) query: string,
		@Query('limit', ZodValidationLimitPipe) limit: number,
	) {
		const result = await this.searchReceivers.execute({
			query,
			limit,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		return {
			receivers: result.value.receivers.map((item) =>
				ReceiverDetailsPresenter.toHttp(item),
			),
		}
	}
}
