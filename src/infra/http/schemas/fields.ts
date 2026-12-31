import { z } from 'zod'

const MAX_TEXT_LENGTH = 255
const MAX_DETAILS_LENGTH = 1000
const MIN_PASSWORD_LENGTH = 8
// bcrypt ignores what comes after 72 bytes
const MAX_PASSWORD_BYTES = 72

export const requiredText = z.string().trim().min(1).max(MAX_TEXT_LENGTH)

export const emailField = z.string().trim().email().max(MAX_TEXT_LENGTH)

export const detailsField = z.string().trim().min(1).max(MAX_DETAILS_LENGTH)

export const newPassword = z
	.string()
	.min(MIN_PASSWORD_LENGTH)
	.refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, {
		message: `Must have at most ${MAX_PASSWORD_BYTES} bytes`,
	})

export const orderStatusCode = z.enum([
	'POSTED',
	'PICKED',
	'TRANSFER_PROGRESS',
	'AWAITING_PICK_UP',
	'TRANSFER_FINISHED',
	'ON_ROUTE',
	'DELIVERED',
	'CANCELED',
	'RETURNED',
])
