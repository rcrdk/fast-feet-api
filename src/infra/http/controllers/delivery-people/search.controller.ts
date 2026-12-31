import { Controller, Get, HttpCode, Query } from '@nestjs/common'

import { SearchDeliveryPeopleUseCase } from '@/domain/logistic/application/use-cases/delivery-person/search'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationLimitPipe } from '../../pipes/zod-validation-limit.pipe'
import { ZodValidationQueryPipe } from '../../pipes/zod-validation-query.pipe'
import { DeliveryPersonDetailsPresenter } from '../../presenters/delivery-person.presenter'

@Controller('/delivery-people/search')
export class SearchDeliveryPeopleAccountController {
	constructor(private searchDeliveryPeople: SearchDeliveryPeopleUseCase) {}

	@Get()
	@HttpCode(200)
	@Roles('ADMINISTRATOR')
	async handle(
		@Query('query', ZodValidationQueryPipe) query: string,
		@Query('limit', ZodValidationLimitPipe) limit: number,
	) {
		const result = await this.searchDeliveryPeople.execute({
			query,
			limit,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		return {
			deliveryPeople: result.value.deliveryPeople.map((item) =>
				DeliveryPersonDetailsPresenter.toHttp(item),
			),
		}
	}
}
