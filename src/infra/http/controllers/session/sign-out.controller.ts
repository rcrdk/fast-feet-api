import { Controller, Delete, HttpCode, Res } from '@nestjs/common'
import { Response } from 'express'

import { Public } from '@/infra/auth/public.decorator'
import { clearSessionCookie } from '@/infra/auth/session'

@Controller('/session')
@Public()
export class SignOutController {
	@Delete()
	@HttpCode(204)
	handle(@Res({ passthrough: true }) res: Response) {
		clearSessionCookie(res)
	}
}
