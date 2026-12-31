import {
	Controller,
	HttpCode,
	Param,
	ParseUUIDPipe,
	Patch,
} from '@nestjs/common'

import { ReadNotificationUseCase } from '@/domain/notification/application/use-cases/read-notification'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

import { NotificationPresenter } from '../../presenters/notification.presenter'

@Controller('/notifications/:notificationId/read')
export class ReadNotificationController {
	constructor(private readNotification: ReadNotificationUseCase) {}

	@Patch()
	@HttpCode(200)
	@Roles('ADMINISTRATOR')
	async handle(@Param('notificationId', ParseUUIDPipe) notificationId: string) {
		const result = await this.readNotification.execute({
			notificationId,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		return {
			notification: NotificationPresenter.toHttp(result.value.notification),
		}
	}
}
