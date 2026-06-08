export interface UploadedFile {
	url: string;
	publicId: string;
	format: string;
	size: number;
}

export interface UploadResponse {
	message: string;
	file?: UploadedFile;
	files?: UploadedFile[];
}
