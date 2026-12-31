import { UseCaseError } from '@/core/errors/use-case-error'

export class OrderAlreadyFinishedError extends Error implements UseCaseError {
	constructor() {
		super('The order was already delivered, canceled or returned.')
	}
}
