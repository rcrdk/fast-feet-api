import { UseCaseError } from '@/core/errors/use-case-error'

export class AttachmentAlreadyUsedError extends Error implements UseCaseError {
	constructor() {
		super('The attachment already belongs to another delivery.')
	}
}
