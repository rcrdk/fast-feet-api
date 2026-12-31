import { UseCaseError } from '@/core/errors/use-case-error'

export class DeliveryPersonRequiredError extends Error implements UseCaseError {
	constructor() {
		super('The order has no delivery person. Inform one.')
	}
}
