import {
	Controller,
	FileTypeValidator,
	MaxFileSizeValidator,
	ParseFilePipe,
	Post,
	UploadedFile,
	UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'

import { UploadAndCreateAttachmentUseCase } from '@/domain/logistic/application/use-cases/attachments/upload-and-create-attachment'
import { CurrentUser } from '@/infra/auth/current-user.decorator'
import { UserPayload } from '@/infra/auth/jwt.strategy'
import { toHttpException } from '@/infra/http/errors/to-http-exception'

const MAX_FILE_SIZE_IN_BYTES = 1024 * 1024 * 2

@Controller('/attachments')
export class UploadAttachmentController {
	constructor(
		private uploadAndCreateAttachment: UploadAndCreateAttachmentUseCase,
	) {}

	@Post()
	@UseInterceptors(
		FileInterceptor('file', {
			limits: { fileSize: MAX_FILE_SIZE_IN_BYTES, files: 1 },
		}),
	)
	async handle(
		@UploadedFile(
			new ParseFilePipe({
				validators: [
					new MaxFileSizeValidator({
						maxSize: MAX_FILE_SIZE_IN_BYTES,
					}),
					new FileTypeValidator({ fileType: '.(png|jpg|jpeg|pdf)' }),
				],
			}),
		)
		file: Express.Multer.File,
		@CurrentUser() user: UserPayload,
	) {
		const result = await this.uploadAndCreateAttachment.execute({
			fileName: file.originalname,
			fileType: file.mimetype,
			body: file.buffer,
			uploaderId: user.sub,
		})

		if (result.isLeft()) {
			throw toHttpException(result.value)
		}

		const { attachment } = result.value

		return {
			attachmentId: attachment.id.toString(),
		}
	}
}
