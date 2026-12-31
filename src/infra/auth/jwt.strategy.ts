import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { Request } from 'express'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { z } from 'zod'

import { PrismaService } from '../database/prisma/prisma.service'
import { EnvService } from '../env/env.service'
import { SESSION_COOKIE } from './session'

const tokenPayloadSchema = z.object({
	sub: z.string().uuid(),
	role: z.enum(['ADMINISTRATOR', 'DELIVERY_PERSON']),
	sessionVersion: z.number().int(),
})

export type UserPayload = z.infer<typeof tokenPayloadSchema>

function fromCookies(request: Request) {
	return request.signedCookies?.[SESSION_COOKIE] || null
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(
		config: EnvService,
		private prisma: PrismaService,
	) {
		const publicKey = config.get('JWT_PUBLIC_KEY')

		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				fromCookies,
				ExtractJwt.fromAuthHeaderAsBearerToken(),
			]),
			ignoreExpiration: false,
			secretOrKey: Buffer.from(publicKey, 'base64'),
			algorithms: ['RS256'],
		})
	}

	async validate(payload: unknown): Promise<UserPayload> {
		const token = tokenPayloadSchema.safeParse(payload)

		if (!token.success) {
			throw new UnauthorizedException()
		}

		const { sub, role, sessionVersion } = token.data

		const user = await this.prisma.user.findUnique({
			where: { id: sub, role, sessionVersion, deletedAt: null },
			select: { id: true },
		})

		if (!user) {
			throw new UnauthorizedException()
		}

		return token.data
	}
}
