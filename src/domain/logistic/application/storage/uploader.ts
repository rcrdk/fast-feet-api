import type { Readable } from 'node:stream'

export interface UploadParams {
	fileName: string
	fileType: string
	body: Buffer
}

export interface UploadBody {
	url: string
}

export interface StoredFile {
	fileType: string
	body: Readable
}

export abstract class Uploader {
	abstract upload(params: UploadParams): Promise<UploadBody>
	abstract download(url: string): Promise<StoredFile | null>
}
