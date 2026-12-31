import {
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'

import { RecoverReceiverUseCase } from '@/domain/logistic/application/use-cases/receiver/recover'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

@Controller('/receivers/:receiverId/recover')
export class RecoverReceiverController {
	constructor(private recoverReceiver: RecoverReceiverUseCase) {}

	@Patch()
	@HttpCode(204)
	@Roles('ADMINISTRATOR')
	async handle(@Param('receiverId', ParseUUIDPipe) receiverId: string) {
		const result = await this.recoverReceiver.execute({
			personId: receiverId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}
	}
}
