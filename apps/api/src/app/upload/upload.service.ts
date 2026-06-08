// services/uploadService.ts

import type { UploadApiResponse } from 'cloudinary';
import cloudinary from '@/lib/cloudinary';

export const deleteFile = async (publicId: string): Promise<object> => {
	return await cloudinary.uploader.destroy(publicId);
};

export const uploadBuffer = async (
	buffer: Buffer,
	options: object = {},
): Promise<UploadApiResponse> => {
	return new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{ folder: 'uploads', ...options },
			(error, result) => {
				if (error || !result) return reject(error);
				resolve(result);
			},
		);
		stream.end(buffer);
	});
};
