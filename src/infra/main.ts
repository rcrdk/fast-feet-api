import { NestFactory } from '@nestjs/core'

import { AppModule } from './app.module'
import { configureApp } from './configure-app'
import { EnvService } from './env/env.service'

async function bootstrap() {
	const app = await NestFactory.create(AppModule)
	const port = app.get(EnvService).get('PORT')

	configureApp(app)

	await app.listen(port)
}
bootstrap()
