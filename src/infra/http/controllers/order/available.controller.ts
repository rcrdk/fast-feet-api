import { Controller, Get, HttpCode, Query } from '@nestjs/common'

import { FetchAvailableOrdersUseCase } from '@/domain/logistic/application/use-cases/order/fetch-available'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { ZodValidationPagePipe } from '../../pipes/zod-validation-page.pipe'
import { ZodValidationPerPagePipe } from '../../pipes/zod-validation-per-page.pipe'
import { AvailableOrderItemPresenter } from '../../presenters/available-order-item.presenter'

@Controller('/orders/available')
export class FetchAvailableOrdersController {
	constructor(private fetchAvailableOrders: FetchAvailableOrdersUseCase) {}

	@Get()
	@HttpCode(200)
	@Roles('ADMINISTRATOR', 'DELIVERY_PERSON')
	async handle(
		@Query('city') city: string,
		@Query('state') state: string,
		@Query('page', ZodValidationPagePipe) page: number,
		@Query('perPage', ZodValidationPerPagePipe) perPage: number,
	) {
		const result = await this.fetchAvailableOrders.execute({
			city,
			state,
			page,
			perPage,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		return {
			data: result.value.data.map((item) =>
				AvailableOrderItemPresenter.toHttp(item),
			),
			totalItems: result.value.totalItems,
			totalPages: result.value.totalPages,
			perPage: result.value.perPage,
		}
	}
}
