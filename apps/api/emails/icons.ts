type ImageType = {
	size?: string;
	type?: 'svg' | 'png';
};

export function getIcons(
	name: string,
	category: string,
	options?: ImageType,
): string {
	const { size = '32x32', type = 'png' } = options || {};
	if (type === 'svg')
		return `https://uxwing.com/wp-content/themes/uxwing/download/${category}/${name}.svg`;
	return `https://uxwing.com/wp-admin/admin-ajax.php?action=resize_image&size=${size}&file=${name}.png&category_slug=${category}`;
}
