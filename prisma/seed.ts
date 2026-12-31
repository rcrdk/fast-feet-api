import { fakerPT_BR as fakerBrazilian } from '@faker-js/faker'
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

const SEED_PASSWORD = '12345678'
const ONE_HOUR_IN_MS = 1000 * 60 * 60

async function main() {
	if (process.env.NODE_ENV === 'production') {
		throw new Error('The seed creates accounts with a public password.')
	}

	const administrator = await prisma.user.create({
		data: {
			name: fakerBrazilian.person.fullName(),
			documentNumber: '999.999.999-99',
			role: 'ADMINISTRATOR',
			phone: fakerBrazilian.phone.number(),
			email: fakerBrazilian.internet.email(),
			password: await hash(SEED_PASSWORD, 8),
			city: fakerBrazilian.location.city(),
			state: fakerBrazilian.location.state(),
		},
	})

	const deliveryPerson = await prisma.user.create({
		data: {
			name: fakerBrazilian.person.fullName(),
			documentNumber: '666.666.666-66',
			role: 'DELIVERY_PERSON',
			phone: fakerBrazilian.phone.number(),
			email: fakerBrazilian.internet.email(),
			password: await hash(SEED_PASSWORD, 8),
			city: fakerBrazilian.location.city(),
			state: fakerBrazilian.location.state(),
		},
	})

	const distributionCenterOne = await prisma.distributionCenter.create({
		data: {
			name: fakerBrazilian.company.name(),
			city: fakerBrazilian.location.city(),
			state: fakerBrazilian.location.state(),
		},
	})

	const distributionCenterTwo = await prisma.distributionCenter.create({
		data: {
			name: fakerBrazilian.company.name(),
			city: fakerBrazilian.location.city(),
			state: fakerBrazilian.location.state(),
		},
	})

	const receiver = await prisma.receiver.create({
		data: {
			name: fakerBrazilian.person.fullName(),
			documentNumber: '000.000.000-00',
			phone: fakerBrazilian.phone.number(),
			email: fakerBrazilian.internet.email(),
			address: fakerBrazilian.location.streetAddress(),
			city: fakerBrazilian.location.city(),
			state: fakerBrazilian.location.state(),
			neighborhood: fakerBrazilian.location.secondaryAddress(),
			zipCode: fakerBrazilian.location.zipCode(),
			reference: fakerBrazilian.lorem.sentence(),
		},
	})

	const order = await prisma.order.create({
		data: {
			creatorId: administrator.id,
			receiverId: receiver.id,
			deliveryPersonId: deliveryPerson.id,
			currentStatusCode: 'TRANSFER_PROGRESS',
			currentLocationId: distributionCenterTwo.id,
			originLocationId: distributionCenterOne.id,
		},
	})

	const now = Date.now()

	await prisma.status.createMany({
		data: [
			{
				orderId: order.id,
				statusCode: 'POSTED',
				updatedAt: new Date(now - 2 * ONE_HOUR_IN_MS),
				creatorId: administrator.id,
				currentLocationId: distributionCenterOne.id,
			},
			{
				orderId: order.id,
				statusCode: 'PICKED',
				updatedAt: new Date(now - 1 * ONE_HOUR_IN_MS),
				creatorId: deliveryPerson.id,
				currentLocationId: distributionCenterOne.id,
			},
			{
				orderId: order.id,
				statusCode: 'TRANSFER_PROGRESS',
				updatedAt: new Date(now),
				creatorId: deliveryPerson.id,
				currentLocationId: distributionCenterTwo.id,
			},
		],
	})
}

main()
	.then(async () => {
		await prisma.$disconnect()
	})
	.catch(async (e) => {
		console.error(e)
		await prisma.$disconnect()
		process.exit(1)
	})
