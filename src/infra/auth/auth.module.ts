import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'

import { DatabaseModule } from '../database/database.module'
import { EnvModule } from '../env/env.module'
import { EnvService } from '../env/env.service'
import { JwtStrategy } from './jwt.strategy'
import { JwtAuthGuard } from './jwt-auth.guard'
import { SESSION_DURATION_IN_SECONDS } from './session'
import { SignInLimiter } from './sign-in-limiter'
import { UserRolesGuard } from './user-roles.guard'

@Module({
	imports: [
		DatabaseModule,
		PassportModule,
		JwtModule.registerAsync({
			imports: [EnvModule],
			inject: [EnvService],
			global: true,
			useFactory(env: EnvService) {
				const privateKey = env.get('JWT_SECRET_KEY')
				const publicKey = env.get('JWT_PUBLIC_KEY')

				return {
					signOptions: {
						algorithm: 'RS256',
						expiresIn: SESSION_DURATION_IN_SECONDS,
					},
					privateKey: Buffer.from(privateKey, 'base64'),
					publicKey: Buffer.from(publicKey, 'base64'),
				}
			},
		}),
	],
	providers: [
		JwtStrategy,
		EnvService,
		SignInLimiter,
		{
			provide: APP_GUARD,
			useClass: JwtAuthGuard,
		},
		{
			provide: APP_GUARD,
			useClass: UserRolesGuard,
		},
	],
	exports: [SignInLimiter],
})
export class AuthModule {}
