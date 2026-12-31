import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'
import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { Attachment } from '@/domain/logistic/enterprise/entities/attachment'

import { AttachmentsRepository } from '../../repositories/attachments.repository'
import { Uploader } from '../../storage/uploader'
import { InvalidAttachemntTypeError } from '../errors/invalid-attachment-type-error'

interface UploadAndCreateAttachmentUseCaseRequest {
	fileName: string
	fileType: string
	body: Buffer
	uploaderId: string
}

type UploadAndCreateAttachmentUseCaseResponse = Either<
	InvalidAttachemntTypeError,
	{
		attachment: Attachment
	}
>

@Injectable()
export class UploadAndCreateAttachmentUseCase {
	constructor(
		private attachmentsRepository: AttachmentsRepository,
		private uploader: Uploader,
	) {}

	async execute({
		fileName,
		fileType,
		body,
		uploaderId,
	}: UploadAndCreateAttachmentUseCaseRequest): Promise<UploadAndCreateAttachmentUseCaseResponse> {
		if (!/^image\/(jpeg|png)$|^application\/pdf$/.test(fileType)) {
			return left(new InvalidAttachemntTypeError(fileType))
		}

		const { url } = await this.uploader.upload({ fileName, fileType, body })

		const attachment = Attachment.create({
			url,
			uploaderId: new UniqueEntityId(uploaderId),
		})

		await this.attachmentsRepository.create(attachment)

		return right({ attachment })
	}
}
