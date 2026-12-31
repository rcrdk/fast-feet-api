import { makeOrder } from 'test/factories/make-order'

import { UniqueEntityId } from '@/core/entities/unique-entity-id'
import { OrderStatusCode } from '@/core/repositories/statuses'

describe('order', () => {
	it.each<[OrderStatusCode, OrderStatusCode, boolean]>([
		['POSTED', 'PICKED', true],
		['POSTED', 'DELIVERED', false],
		['AWAITING_PICK_UP', 'PICKED', true],
		['PICKED', 'PICKED', false],
		['PICKED', 'DELIVERED', true],
		['TRANSFER_PROGRESS', 'DELIVERED', false],
		['ON_ROUTE', 'ON_ROUTE', true],
		['DELIVERED', 'ON_ROUTE', false],
		['CANCELED', 'PICKED', false],
		['CANCELED', 'RETURNED', true],
		['RETURNED', 'ON_ROUTE', false],
	])('should answer if %s can change to %s: %s', (from, to, expected) => {
		const order = makeOrder({ currentStatusCode: from })

		expect(order.canChangeTo(to)).toBe(expected)
	})

	it('should go back to the origin when it is returned', () => {
		const order = makeOrder({
			originLocationId: new UniqueEntityId('origin'),
			currentLocationId: new UniqueEntityId('current'),
			currentStatusCode: 'ON_ROUTE',
		})

		order.changeStatus('RETURNED')

		expect(order.currentLocationId.toString()).toBe('origin')
	})

	it('should not create an event when it is loaded from the database', () => {
		const loadedOrder = makeOrder({}, new UniqueEntityId('order-01'))

		expect(loadedOrder.domainEvents).toHaveLength(0)
		expect(makeOrder().domainEvents).toHaveLength(1)
	})
})
