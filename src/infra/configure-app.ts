import { INestApplication } from '@nestjs/common'
import cookieParser from 'cookie-parser'

import { EnvService } from './env/env.service'

/** HTTP setup shared by the server and the end-to-end tests. */
export function configureApp(app: INestApplication) {
	const env = app.get(EnvService)

	app.use(cookieParser(env.get('COOKIE_SECRET')))
	app.enableCors({
		origin: env.get('CORS_ORIGINS'),
		credentials: true,
	})
}
