type PaginatedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

function isPaginatedResponse<T>(value: unknown): value is PaginatedResponse<T> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    Array.isArray(record.items) &&
    typeof record.page === "number" &&
    typeof record.totalPages === "number"
  );
}

export async function fetchAllPages<T>(
  path: string,
  inputParams: URLSearchParams,
  signal?: AbortSignal
): Promise<T[]> {
  const pageSize = 100;
  const params = new URLSearchParams(inputParams);
  params.set("page", "1");
  params.set("pageSize", String(pageSize));

  const firstResponse = await fetch(`${path}?${params.toString()}`, { signal });
  if (!firstResponse.ok) {
    throw new Error(`Request failed with status ${firstResponse.status}`);
  }

  const firstPayload = (await firstResponse.json()) as unknown;
  if (Array.isArray(firstPayload)) return firstPayload as T[];
  if (!isPaginatedResponse<T>(firstPayload)) {
    throw new Error("Unexpected paginated response");
  }

  const items = [...firstPayload.items];
  for (let page = 2; page <= firstPayload.totalPages; page += 1) {
    params.set("page", String(page));
    const response = await fetch(`${path}?${params.toString()}`, { signal });
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    const payload = (await response.json()) as unknown;
    if (!isPaginatedResponse<T>(payload)) {
      throw new Error("Unexpected paginated response");
    }
    items.push(...payload.items);
  }

  return items;
}
