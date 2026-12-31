import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'
import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'
import { UserRoles } from '@/core/repositories/roles'

import { AttachmentsRepository } from '../../repositories/attachments.repository'
import { StoredFile, Uploader } from '../../storage/uploader'

interface DownloadAttachmentUseCaseRequest {
	attachmentId: string
	authPersonId: string
	authPersonRole: UserRoles
}

type DownloadAttachmentUseCaseResponse = Either<
	ResourceNotFoundError,
	{
		file: StoredFile
	}
>

@Injectable()
export class DownloadAttachmentUseCase {
	constructor(
		private attachmentsRepository: AttachmentsRepository,
		private uploader: Uploader,
	) {}

	async execute({
		attachmentId,
		authPersonId,
		authPersonRole,
	}: DownloadAttachmentUseCaseRequest): Promise<DownloadAttachmentUseCaseResponse> {
		const attachment = await this.attachmentsRepository.findById(attachmentId)

		const canAccess =
			authPersonRole === 'ADMINISTRATOR' ||
			attachment?.uploaderId?.toString() === authPersonId

		if (!attachment || !canAccess) {
			return left(new ResourceNotFoundError())
		}

		const file = await this.uploader.download(attachment.url)

		return file ? right({ file }) : left(new ResourceNotFoundError())
	}
}
