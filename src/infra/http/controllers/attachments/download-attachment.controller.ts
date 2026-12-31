import {
	Controller,
	Get,
	Header,
	Param,
	ParseUUIDPipe,
	StreamableFile,
} from '@nestjs/common'

import { DownloadAttachmentUseCase } from '@/domain/logistic/application/use-cases/attachments/download-attachment'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { Roles } from '@/infra/auth/user-roles.decorator'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

@Controller('/attachments/:attachmentId')
export class DownloadAttachmentController {
	constructor(private downloadAttachment: DownloadAttachmentUseCase) {}

	@Get()
	@Roles('ADMINISTRATOR', 'DELIVERY_PERSON')
	@Header('X-Content-Type-Options', 'nosniff')
	async handle(
		@Param('attachmentId', ParseUUIDPipe) attachmentId: string,
		@CurrentUser() user: UserPayload,
	) {
		const result = await this.downloadAttachment.execute({
			attachmentId,
			authPersonId: user.sub,
			authPersonRole: user.role,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		const { body, fileType } = result.value.file

		return new StreamableFile(body, {
			type: fileType,
			disposition: 'attachment',
		})
	}
}
