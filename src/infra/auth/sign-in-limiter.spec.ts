import { SignInLimiter } from './sign-in-limiter'

const DOCUMENT_NUMBER = '000.000.000-00'
const MAX_ATTEMPTS = 10

describe('sign in limiter', () => {
	let limiter: SignInLimiter

	const consumeAll = () => {
		for (let index = 0; index < MAX_ATTEMPTS; index++) {
			limiter.consume('DELIVERY_PERSON', DOCUMENT_NUMBER)
		}
	}

	beforeEach(() => {
		vi.useFakeTimers()
		limiter = new SignInLimiter()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it('should block an account only after the last allowed attempt', () => {
		expect(consumeAll).not.toThrow()
		expect(() => limiter.consume('DELIVERY_PERSON', DOCUMENT_NUMBER)).toThrow(
			'Too many attempts',
		)
	})

	it('should not block another account', () => {
		consumeAll()

		expect(() =>
			limiter.consume('ADMINISTRATOR', DOCUMENT_NUMBER),
		).not.toThrow()
	})

	it('should allow attempts again after the time or a sign in', () => {
		consumeAll()
		vi.advanceTimersByTime(1000 * 60 * 15)
		expect(consumeAll).not.toThrow()

		limiter.reset('DELIVERY_PERSON', DOCUMENT_NUMBER)
		expect(consumeAll).not.toThrow()
	})
})
