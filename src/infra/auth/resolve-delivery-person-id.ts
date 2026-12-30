import { UnauthorizedException } from '@nestjs/common'

import { UserPayload } from './jwt.strategy'

export function resolveDeliveryPersonId(
	user: UserPayload,
	requestedId?: string,
) {
	if (!requestedId || requestedId === user.sub) {
		return user.sub
	}

	if (user.role !== 'ADMINISTRATOR') {
		throw new UnauthorizedException('Access not allowed.')
	}

	return requestedId
}
