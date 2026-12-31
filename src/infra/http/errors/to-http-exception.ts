import {
	BadRequestException,
	ConflictException,
	ForbiddenException,
	HttpException,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common'

import { ResourceNotFoundError } from '@/core/errors/resource-not-found-error'
import { UnauthorizedError } from '@/core/errors/unauthorized-error'
import { UseCaseError } from '@/core/errors/use-case-error'
import { AttachmentAlreadyUsedError } from '@/domain/logistic/application/use-cases/errors/attachment-already-used-error'
import { InvalidCredentialsError } from '@/domain/logistic/application/use-cases/errors/invalid-credentials-error'
import { InvalidStatusTransitionError } from '@/domain/logistic/application/use-cases/errors/invalid-status-transition-error'
import { OrderAlreadyChangedError } from '@/domain/logistic/application/use-cases/errors/order-already-changed-error'
import { OrderAlreadyFinishedError } from '@/domain/logistic/application/use-cases/errors/order-already-finished-error'
import { UserAlreadyExistsError } from '@/domain/logistic/application/use-cases/errors/user-already-exists-error'

const CONFLICT_ERRORS = [
	AttachmentAlreadyUsedError,
	InvalidStatusTransitionError,
	OrderAlreadyChangedError,
	OrderAlreadyFinishedError,
	UserAlreadyExistsError,
]

export function toHttpException(error: UseCaseError): HttpException {
	const isConflict = CONFLICT_ERRORS.some((type) => error instanceof type)

	if (isConflict) {
		return new ConflictException(error.message)
	}

	if (error instanceof ResourceNotFoundError) {
		return new NotFoundException(error.message)
	}

	if (error instanceof UnauthorizedError) {
		return new ForbiddenException(error.message)
	}

	if (error instanceof InvalidCredentialsError) {
		return new UnauthorizedException(error.message)
	}

	return new BadRequestException(error.message)
}
