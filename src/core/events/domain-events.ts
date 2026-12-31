import { Logger } from '@nestjs/common'

import { AggregateRoot } from '../entities/aggregate-root'
import { DomainEvent } from './domain-event'

type DomainEventCallback = (event: unknown) => unknown

export class DomainEvents {
	private static readonly logger = new Logger(DomainEvents.name)
	private static handlersMap: Record<string, DomainEventCallback[]> = {}

	public static shouldRun = true

	public static dispatchEventsForAggregate(aggregate: AggregateRoot<unknown>) {
		const events = aggregate.domainEvents

		aggregate.clearEvents()
		events.forEach((event) => this.dispatch(event))
	}

	public static register(
		callback: DomainEventCallback,
		eventClassName: string,
	) {
		const wasEventRegisteredBefore = eventClassName in this.handlersMap

		if (!wasEventRegisteredBefore) {
			this.handlersMap[eventClassName] = []
		}

		this.handlersMap[eventClassName].push(callback)
	}

	public static clearHandlers() {
		this.handlersMap = {}
	}

	private static dispatch(event: DomainEvent) {
		if (!this.shouldRun) {
			return
		}

		const eventClassName = event.constructor.name
		const handlers = this.handlersMap[eventClassName] ?? []

		for (const handler of handlers) {
			this.runHandler(handler, event)
		}
	}

	// Handlers run after the request was answered. An error that escapes from
	// here is an unhandled rejection, which stops the whole process.
	private static async runHandler(
		handler: DomainEventCallback,
		event: DomainEvent,
	) {
		try {
			await handler(event)
		} catch (error) {
			this.logger.error(
				`Handler of ${event.constructor.name} failed`,
				error instanceof Error ? error.stack : String(error),
			)
		}
	}
}
