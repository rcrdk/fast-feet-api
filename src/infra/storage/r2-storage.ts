import { randomUUID } from 'node:crypto'
import type { Readable } from 'node:stream'

import {
	GetObjectCommand,
	NoSuchKey,
	PutObjectCommand,
	S3Client,
} from '@aws-sdk/client-s3'
import { Injectable } from '@nestjs/common'

import {
	Uploader,
	UploadParams,
} from '@/domain/logistic/application/storage/uploader'

import { EnvService } from '../env/env.service'

@Injectable()
export class R2Storage implements Uploader {
	private client: S3Client

	constructor(private envService: EnvService) {
		const accountId = envService.get('CLOUDFLARE_ACCOUNT_ID')

		this.client = new S3Client({
			endpoint: `https://${accountId}.r2.cloudflarestorage.com/`,
			region: 'auto',
			credentials: {
				accessKeyId: envService.get('AWS_ACCESS_KEY'),
				secretAccessKey: envService.get('AWS_SECRET_KEY'),
			},
		})
	}

	async upload({ fileName, fileType, body }: UploadParams) {
		const uploadid = randomUUID()
		const uniqueFileName = `${uploadid}-${fileName}`

		await this.client.send(
			new PutObjectCommand({
				Bucket: this.envService.get('AWS_BUCKET'),
				Key: uniqueFileName,
				ContentType: fileType,
				Body: body,
			}),
		)

		return {
			url: uniqueFileName,
		}
	}

	async download(url: string) {
		try {
			const file = await this.client.send(
				new GetObjectCommand({
					Bucket: this.envService.get('AWS_BUCKET'),
					Key: url,
				}),
			)

			return {
				fileType: file.ContentType ?? 'application/octet-stream',
				body: file.Body as Readable,
			}
		} catch (error) {
			if (error instanceof NoSuchKey) {
				return null
			}

			throw error
		}
	}
}
