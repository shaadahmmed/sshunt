export type ApiResponse<T> = {
	data: T
	message: string
}

export type PaginatedResponse<T> = {
	data: T[]
	meta: {
		total: number
		page: number
		limit: number
	}
	message: string
}
