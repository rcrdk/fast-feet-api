import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'

import {
	Uploader,
	UploadParams,
} from '@/domain/logistic/application/storage/uploader'

interface Upload extends UploadParams {
	url: string
}

export class FakeUploader implements Uploader {
	public uploads: Upload[] = []

	async upload(params: UploadParams) {
		const url = randomUUID()

		this.uploads.push({ ...params, url })

		return { url }
	}

	async download(url: string) {
		const upload = this.uploads.find((item) => item.url === url)

		return upload
			? { fileType: upload.fileType, body: Readable.from(upload.body) }
			: null
	}
}
