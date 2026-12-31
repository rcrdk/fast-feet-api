import { UseCaseError } from '@/core/errors/use-case-error'

export class OrderAlreadyChangedError extends Error implements UseCaseError {
	constructor() {
		super('The order was changed by someone else. Load it again and retry.')
	}
}
