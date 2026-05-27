export interface ApiResponse<T, M = never> {
    data: T
    meta?: M
}
