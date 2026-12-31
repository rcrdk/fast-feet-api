import { UseCaseError } from '@/core/errors/use-case-error'

export class InvalidStatusTransitionError
	extends Error
	implements UseCaseError
{
	constructor(from: string, to: string) {
		super(`An order can not go from ${from} to ${to}.`)
	}
}
