import type { Request } from 'express';
import multer, { type FileFilterCallback } from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from './cloudinary';

function makeStorage(folder: string, resourceType: 'image' | 'raw' | 'auto' = 'image') {
	return new CloudinaryStorage({
		cloudinary,
		params: async (_req: Request, file: Express.Multer.File) => ({
			folder,
			resource_type: resourceType,
			public_id: `${Date.now()}-${file.originalname.replace(/\.[^.]+$/, '')}`,
		}),
	});
}

const imageFilter = (
	_req: Request,
	file: Express.Multer.File,
	cb: FileFilterCallback,
) => {
	const allowed = ['image/jpeg', 'image/png', 'image/webp'];
	allowed.includes(file.mimetype)
		? cb(null, true)
		: cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
};

const docFilter = (
	_req: Request,
	file: Express.Multer.File,
	cb: FileFilterCallback,
) => {
	const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
	allowed.includes(file.mimetype)
		? cb(null, true)
		: cb(new Error('Only PDF and image files are allowed'));
};

const anyFilter = (
	_req: Request,
	file: Express.Multer.File,
	cb: FileFilterCallback,
) => {
	const allowed = [
		'image/jpeg',
		'image/png',
		'image/webp',
		'application/pdf',
	];
	allowed.includes(file.mimetype)
		? cb(null, true)
		: cb(new Error('Unsupported file type'));
};

// Student avatar — scholarship-hunt/users/
export const uploadAvatar = multer({
	storage: makeStorage('scholarship-hunt/users', 'image'),
	fileFilter: imageFilter,
	limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// Agency logo — scholarship-hunt/agencies/
export const uploadAgencyLogo = multer({
	storage: makeStorage('scholarship-hunt/agencies', 'image'),
	fileFilter: imageFilter,
	limits: { fileSize: 5 * 1024 * 1024 },
});

// Agency verification documents — scholarship-hunt/agencies/
export const uploadAgencyDocuments = multer({
	storage: makeStorage('scholarship-hunt/agencies', 'raw'),
	fileFilter: docFilter,
	limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

// Scholarship cover image — scholarship-hunt/scholarships/
export const uploadScholarshipCover = multer({
	storage: makeStorage('scholarship-hunt/scholarships', 'image'),
	fileFilter: imageFilter,
	limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// Application step documents — scholarship-hunt/applications/
export const uploadApplicationDocument = multer({
	storage: makeStorage('scholarship-hunt/applications', 'raw'),
	fileFilter: docFilter,
	limits: { fileSize: 20 * 1024 * 1024 },
});

// Chat file attachments — scholarship-hunt/chat/
export const uploadChatFile = multer({
	storage: makeStorage('scholarship-hunt/chat', 'auto'),
	fileFilter: anyFilter,
	limits: { fileSize: 20 * 1024 * 1024 },
});
