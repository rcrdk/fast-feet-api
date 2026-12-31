/* eslint-disable prettier/prettier */
import { PaginationData } from '@/core/repositories/pagination-data'
import { PaginationParams } from '@/core/repositories/pagination-params'
import { OrderStatusCode } from '@/core/repositories/statuses'

import { Order } from '../../enterprise/entities/order'
import { AvailableOrderItem } from '../../enterprise/entities/value-objects/available-order-item'
import { DeliveryPersonOrderItem } from '../../enterprise/entities/value-objects/delivery-person-order-item'
import { OrderDetails } from '../../enterprise/entities/value-objects/order-details'
import { SearchOrderItem } from '../../enterprise/entities/value-objects/search-order-item'

export type FindManyByAvailabilityParams = PaginationParams & {
	city: string
	state: string
}

export type FindManyByDeliveryPersonParams = PaginationParams & {
	deliveryPersonId: string
}

export type FindManyByReceiverParams = PaginationParams & {
	receiverId: string
}

export interface FindByReceiverParams {
	receiverId: string
	orderId: string
}

export type FindManyByFiltersParams = PaginationParams & {
	currentDeliveryPersonId?: string | null
	currentLocationId?: string | null
	currentStatus?: OrderStatusCode | null
	receiverId?: string | null
	updatedFrom?: string | null
	updatedUntil?: string | null
}

export interface SaveStatusParams {
	order: Order
	previousStatusCode: OrderStatusCode
	previousDeliveryPersonId: string | null
	creatorId: string
	details?: string | null
	attachmentId?: string
}

export abstract class OrderRepository {
	abstract findById(orderId: string): Promise<Order | null>
	abstract findByIdWithDetails(orderId: string): Promise<OrderDetails | null>
	abstract findManyByAvailability(props: FindManyByAvailabilityParams): Promise<PaginationData<AvailableOrderItem[]>>
	abstract findManyByDeliveryPerson(props: FindManyByDeliveryPersonParams): Promise<PaginationData<DeliveryPersonOrderItem[]>>
	abstract findManyByReceiver(props: FindManyByReceiverParams): Promise<PaginationData<Order[]>>
	abstract findManyByFilters(props: FindManyByFiltersParams): Promise<PaginationData<SearchOrderItem[]>>
	abstract findByReceiver(props: FindByReceiverParams): Promise<Order | null>
	abstract create(data: Order): Promise<void>
	abstract delete(data: Order): Promise<void>

	/**
	 * Saves the order and its new status together. Returns false, and saves
	 * nothing, when the order or the attachment changed since they were read.
	 */
	abstract saveStatus(props: SaveStatusParams): Promise<boolean>
}
