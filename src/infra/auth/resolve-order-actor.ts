import { ForbiddenException } from '@nestjs/common'

import { UserPayload } from './jwt.strategy'

/**
 * Says for whom a status change is made. A delivery person acts only for
 * itself. An administrator can act for anyone, and the history keeps its name.
 */
export function resolveOrderActor(user: UserPayload, requestedId?: string) {
	if (user.role === 'ADMINISTRATOR') {
		return { administratorId: user.sub, deliveryPersonId: requestedId }
	}

	const isAnotherPerson = requestedId && requestedId !== user.sub

	if (isAnotherPerson) {
		throw new ForbiddenException('Access not allowed.')
	}

	return { deliveryPersonId: user.sub }
}
