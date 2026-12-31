interface ReceiverArea {
	city: string
	state: string
	neighborhood: string
}

/**
 * What a delivery person needs to choose an order. The other fields are
 * personal data, shown only to whoever takes the order.
 */
export class ReceiverAreaPresenter {
	static toHttp({ city, state, neighborhood }: ReceiverArea) {
		return { city, state, neighborhood }
	}
}
