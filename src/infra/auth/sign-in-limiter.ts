import { HttpException, HttpStatus, Injectable } from '@nestjs/common'

import { UserRoles } from '@/core/repositories/roles'

const MAX_ATTEMPTS = 10
const WINDOW_IN_MS = 1000 * 60 * 15
const MAX_TRACKED_ACCOUNTS = 10_000

interface Attempts {
	count: number
	expiresAt: number
}

/**
 * Limits password attempts per account. The count is in memory, so each
 * instance of the API has its own, and a restart clears it.
 */
@Injectable()
export class SignInLimiter {
	private attempts = new Map<string, Attempts>()

	/** Counts before the password is checked, so parallel calls also count. */
	consume(role: UserRoles, documentNumber: string) {
		const key = this.getKey(role, documentNumber)
		const now = Date.now()
		const current = this.attempts.get(key)
		const isActive = current && current.expiresAt > now

		if (!isActive) {
			this.attempts.delete(key)
			this.makeRoom(now)
			this.attempts.set(key, { count: 1, expiresAt: now + WINDOW_IN_MS })
			return
		}

		if (current.count >= MAX_ATTEMPTS) {
			throw new HttpException(
				'Too many attempts. Try again later.',
				HttpStatus.TOO_MANY_REQUESTS,
			)
		}

		current.count += 1
	}

	reset(role: UserRoles, documentNumber: string) {
		this.attempts.delete(this.getKey(role, documentNumber))
	}

	private getKey(role: UserRoles, documentNumber: string) {
		return `${role}:${documentNumber}`
	}

	// Every entry lasts the same time, so the first of the map is the oldest
	private makeRoom(now: number) {
		for (const [key, { expiresAt }] of this.attempts) {
			const isFull = this.attempts.size >= MAX_TRACKED_ACCOUNTS

			if (expiresAt > now && !isFull) {
				return
			}

			this.attempts.delete(key)
		}
	}
}
