export interface PageInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function paginate(
  page: number,
  limit: number,
  total: number
): PageInfo {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { page: Math.min(Math.max(page, 1), totalPages), limit, total, totalPages };
}
