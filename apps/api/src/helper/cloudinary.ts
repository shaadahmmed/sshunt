export function getCloudinaryPublicId(url: string) {
	const match = url.match(/\/upload\/v\d+\/(.+)\.[a-zA-Z]+$/);
	return match ? match[1] : '';
}
