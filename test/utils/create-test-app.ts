import { INestApplication, Type } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'

import { Uploader } from '@/domain/logistic/application/storage/uploader'
import { Administrator } from '@/domain/logistic/enterprise/entities/administrator'
import { DeliveryPerson } from '@/domain/logistic/enterprise/entities/delivery-person'
import { AppModule } from '@/infra/app.module'
import { configureApp } from '@/infra/configure-app'
import { DatabaseModule } from '@/infra/database/database.module'

import { FakeUploader } from '../storage/fake-uploader'

/** Starts the API as the server does, with the storage kept in memory. */
export async function createTestApp(factories: Type[]) {
	const moduleRef = await Test.createTestingModule({
		imports: [AppModule, DatabaseModule],
		providers: factories,
	})
		.overrideProvider(Uploader)
		.useClass(FakeUploader)
		.compile()

	const app: INestApplication = moduleRef.createNestApplication()

	configureApp(app)
	await app.init()

	const jwt = moduleRef.get(JwtService)

	const signIn = (person: Administrator | DeliveryPerson) => {
		const token = jwt.sign({
			sub: person.id.toString(),
			role: person.role,
			sessionVersion: person.sessionVersion,
		})

		return `Bearer ${token}`
	}

	return { app, moduleRef, signIn }
}
