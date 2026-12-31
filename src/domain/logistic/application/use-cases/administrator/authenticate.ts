import { Injectable } from '@nestjs/common'

import { Either, left, right } from '@/core/either'

import { Encrypter } from '../../cryptography/encrypter'
import { HashComparer } from '../../cryptography/hash-comparer'
import { AdministratorRepository } from '../../repositories/administrator.repository'
import { InvalidCredentialsError } from '../errors/invalid-credentials-error'

interface AuthenticateAdministratorUseCaseRequest {
	documentNumber: string
	password: string
}

type AuthenticateAdministratorUseCaseResponse = Either<
	InvalidCredentialsError,
	{
		accessToken: string
	}
>

@Injectable()
export class AuthenticateAdministratorUseCase {
	constructor(
		private administratorRepository: AdministratorRepository,
		private hashComparer: HashComparer,
		private encrypter: Encrypter,
	) {}

	async execute({
		documentNumber,
		password,
	}: AuthenticateAdministratorUseCaseRequest): Promise<AuthenticateAdministratorUseCaseResponse> {
		// eslint-disable-next-line prettier/prettier
		const administrator = await this.administratorRepository.findByDocumentNumber(documentNumber)

		if (!administrator || administrator.role !== 'ADMINISTRATOR') {
			return left(new InvalidCredentialsError())
		}

		const hasValidPassword = await this.hashComparer.compare(
			password,
			administrator.password,
		)

		if (!hasValidPassword) {
			return left(new InvalidCredentialsError())
		}

		const accessToken = await this.encrypter.encrypt({
			role: administrator.role,
			sub: administrator.id.toString(),
			sessionVersion: administrator.sessionVersion,
		})

		return right({ accessToken })
	}
}
