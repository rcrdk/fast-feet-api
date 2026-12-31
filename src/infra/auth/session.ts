import { CookieOptions, Response } from 'express'

export const SESSION_COOKIE = 'Authentication'
export const SESSION_DURATION_IN_SECONDS = 60 * 60 * 24

const COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	secure: true,
	signed: true,
	sameSite: 'lax',
}

export function setSessionCookie(response: Response, accessToken: string) {
	response.cookie(SESSION_COOKIE, accessToken, {
		...COOKIE_OPTIONS,
		maxAge: SESSION_DURATION_IN_SECONDS * 1000,
	})
}

export function clearSessionCookie(response: Response) {
	response.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS)
}
