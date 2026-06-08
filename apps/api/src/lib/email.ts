import { createTransport } from 'nodemailer';
import type { ReactElement } from 'react';
import { render } from 'react-email';
import { env } from '@/env';

const FROM_EMAIL = `"Scholarship Hunt" <${env.EMAIL_ADDRESS}>`;

const transporter = createTransport({
	name: 'gmail',
	service: 'gmail',
	secure: true,
	auth: {
		type: 'OAuth2',
		user: env.EMAIL_ADDRESS,
		clientId: env.EMAIL_CLIENT_ID,
		clientSecret: env.EMAIL_CLIENT_SECRET,
		refreshToken: env.EMAIL_REFRESH_TOKEN,
	},
});

export const sendEmail = async (
	to: string,
	subject: string,
	element: ReactElement,
) => {
	const html = await render(element);
	await transporter.sendMail({
		from: FROM_EMAIL,
		to,
		subject,
		html,
	});
};
