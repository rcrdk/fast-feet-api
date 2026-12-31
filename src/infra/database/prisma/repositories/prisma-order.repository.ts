import { Injectable } from '@nestjs/common'
import dayjs from 'dayjs'

import { DomainEvents } from '@/core/events/domain-events'
import {
	FindByReceiverParams,
	FindManyByAvailabilityParams,
	FindManyByDeliveryPersonParams,
	FindManyByFiltersParams,
	FindManyByReceiverParams,
	OrderRepository,
	SaveStatusParams,
} from '@/domain/logistic/application/repositories/order.repository'
import { Order } from '@/domain/logistic/enterprise/entities/order'

import { PrismaAvailableOrderItemMapper } from '../mappers/prisma-available-order-item.mapper'
import { PrismaDeliveryPersonOrderItemMapper } from '../mappers/prisma-delivery-person-order-item.mapper'
import { PrismaOrderMapper } from '../mappers/prisma-order.mapper'
import { PrismaOrderDetailsMapper } from '../mappers/prisma-order-details.mapper'
import { PrismaSearchOrderItemMapper } from '../mappers/prisma-search-order-item.mapper'
import { PrismaService } from '../prisma.service'

/** Thrown inside a transaction to undo it. */
class StaleDataError extends Error {}

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
	constructor(private prisma: PrismaService) {}

	async findById(id: string) {
		const order = await this.prisma.order.findUnique({
			where: {
				id,
			},
		})

		if (!order) {
			return null
		}

		return PrismaOrderMapper.toDomain(order)
	}

	async findByIdWithDetails(id: string) {
		const order = await this.prisma.order.findUnique({
			where: {
				id,
			},
			include: {
				deliveryPerson: true,
				creator: true,
				currentLocation: true,
				originLocation: true,
				receiver: true,
				orderStatus: {
					include: {
						creator: true,
						currentLocation: true,
						attachments: true,
					},
					orderBy: {
						updatedAt: 'desc',
					},
				},
			},
		})

		if (!order) {
			return null
		}

		return PrismaOrderDetailsMapper.toDomain(order)
	}

	async findManyByAvailability({
		city,
		state,
		page,
		perPage,
	}: FindManyByAvailabilityParams) {
		const orders = await this.prisma.order.findMany({
			where: {
				currentLocation: {
					city: {
						contains: city,
						mode: 'insensitive',
					},
					state: {
						contains: state,
						mode: 'insensitive',
					},
				},
				currentStatusCode: {
					in: ['POSTED', 'AWAITING_PICK_UP'],
				},
				deliveryPersonId: null,
			},
			include: {
				creator: true,
				currentLocation: true,
				receiver: true,
			},
			orderBy: {
				updatedAt: 'desc',
			},
			take: perPage,
			skip: (page - 1) * perPage,
		})

		const countOrders = await this.prisma.order.count({
			where: {
				currentLocation: {
					city: {
						contains: city,
						mode: 'insensitive',
					},
					state: {
						contains: state,
						mode: 'insensitive',
					},
				},
				currentStatusCode: {
					in: ['POSTED', 'AWAITING_PICK_UP'],
				},
				deliveryPersonId: null,
			},
		})

		return {
			data: orders.map((item) => {
				return PrismaAvailableOrderItemMapper.toDomain(item)
			}),
			perPage,
			totalPages: Math.ceil(countOrders / perPage),
			totalItems: countOrders,
		}
	}

	async findManyByDeliveryPerson({
		deliveryPersonId,
		page,
		perPage,
	}: FindManyByDeliveryPersonParams) {
		const orders = await this.prisma.order.findMany({
			where: {
				deliveryPersonId,
			},
			orderBy: {
				updatedAt: 'desc',
			},
			include: {
				originLocation: true,
				currentLocation: true,
				receiver: true,
				creator: true,
			},
			take: perPage,
			skip: (page - 1) * perPage,
		})

		const countOrders = await this.prisma.order.count({
			where: {
				deliveryPersonId,
			},
		})

		return {
			data: orders.map((item) => {
				return PrismaDeliveryPersonOrderItemMapper.toDomain(item)
			}),
			perPage,
			totalPages: Math.ceil(countOrders / perPage),
			totalItems: countOrders,
		}
	}

	async findManyByReceiver({
		receiverId,
		page,
		perPage,
	}: FindManyByReceiverParams) {
		const orders = await this.prisma.order.findMany({
			where: {
				receiverId,
			},
			orderBy: {
				updatedAt: 'desc',
			},
			take: perPage,
			skip: (page - 1) * perPage,
		})

		const countOrders = await this.prisma.order.count({
			where: {
				receiverId,
			},
		})

		return {
			data: orders.map((item) => {
				return PrismaOrderMapper.toDomain(item)
			}),
			perPage,
			totalPages: Math.ceil(countOrders / perPage),
			totalItems: countOrders,
		}
	}

	async findManyByFilters({
		currentDeliveryPersonId,
		currentLocationId,
		currentStatus,
		receiverId,
		updatedFrom,
		updatedUntil,
		page,
		perPage,
	}: FindManyByFiltersParams) {
		const orders = await this.prisma.order.findMany({
			where: {
				deliveryPersonId: currentDeliveryPersonId ?? undefined,
				receiverId: receiverId ?? undefined,
				currentLocationId: currentLocationId ?? undefined,
				currentStatusCode: currentStatus ?? undefined,
				updatedAt: {
					gte: updatedFrom
						? dayjs(updatedFrom).startOf('day').toISOString()
						: undefined,
					lte: updatedUntil
						? dayjs(updatedUntil).endOf('day').toISOString()
						: undefined,
				},
			},
			include: {
				creator: true,
				currentLocation: true,
				deliveryPerson: true,
				receiver: true,
			},
			orderBy: {
				updatedAt: 'desc',
			},
			take: perPage,
			skip: (page - 1) * perPage,
		})

		const countOrders = await this.prisma.order.count({
			where: {
				deliveryPersonId: currentDeliveryPersonId ?? undefined,
				receiverId: receiverId ?? undefined,
				currentLocationId: currentLocationId ?? undefined,
				currentStatusCode: currentStatus ?? undefined,
				updatedAt: {
					gte: updatedFrom
						? dayjs(updatedFrom).startOf('day').toISOString()
						: undefined,
					lte: updatedUntil
						? dayjs(updatedUntil).endOf('day').toISOString()
						: undefined,
				},
			},
		})

		return {
			data: orders.map((item) => {
				return PrismaSearchOrderItemMapper.toDomain(item)
			}),
			perPage,
			totalPages: Math.ceil(countOrders / perPage),
			totalItems: countOrders,
		}
	}

	async findByReceiver({ orderId, receiverId }: FindByReceiverParams) {
		const order = await this.prisma.order.findUnique({
			where: {
				id: orderId,
				receiverId,
			},
		})

		if (!order) {
			return null
		}

		return PrismaOrderMapper.toDomain(order)
	}

	async create(order: Order) {
		const data = PrismaOrderMapper.toPrisma(order)

		await this.prisma.order.create({
			data: {
				...data,
				orderStatus: {
					create: {
						creatorId: data.creatorId,
						currentLocationId: data.originLocationId,
						statusCode: 'POSTED',
					},
				},
			},
		})

		DomainEvents.dispatchEventsForAggregate(order)
	}

	async delete(order: Order) {
		await this.prisma.order.delete({
			where: {
				id: order.id.toString(),
			},
		})
	}

	async saveStatus({
		order,
		previousStatusCode,
		previousDeliveryPersonId,
		creatorId,
		details,
		attachmentId,
	}: SaveStatusParams) {
		const data = PrismaOrderMapper.toPrisma(order)

		try {
			await this.prisma.$transaction(async (transaction) => {
				const updatedOrders = await transaction.order.updateMany({
					where: {
						id: data.id,
						currentStatusCode: previousStatusCode,
						deliveryPersonId: previousDeliveryPersonId,
					},
					data,
				})

				if (updatedOrders.count === 0) {
					throw new StaleDataError()
				}

				const status = await transaction.status.create({
					data: {
						orderId: order.id.toString(),
						creatorId,
						currentLocationId: data.currentLocationId,
						statusCode: order.currentStatusCode,
						details,
					},
				})

				if (!attachmentId) {
					return
				}

				const updatedAttachments = await transaction.attachment.updateMany({
					where: {
						id: attachmentId,
						orderStatusId: null,
					},
					data: {
						orderStatusId: status.id,
					},
				})

				if (updatedAttachments.count === 0) {
					throw new StaleDataError()
				}
			})
		} catch (error) {
			if (error instanceof StaleDataError) {
				return false
			}

			throw error
		}

		DomainEvents.dispatchEventsForAggregate(order)

		return true
	}
}
