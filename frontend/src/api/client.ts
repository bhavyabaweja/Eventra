export interface FieldError {
  field: string;
  message: string;
}

/** A failed API call, carrying the server's error code and field details. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: FieldError[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach Eventra. Check your connection.');
  }

  if (response.status === 204) return undefined as T;
  const data = (await response.json().catch(() => null)) as {
    error?: { code: string; message: string; details?: FieldError[] };
  } | null;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error?.code ?? 'UNKNOWN_ERROR',
      data?.error?.message ?? 'Something went wrong',
      data?.error?.details,
    );
  }
  return data as T;
}

/** One readable line per problem, naming the fields when the server says which they are. */
export function errorMessages(error: unknown): string[] {
  if (error instanceof ApiError && error.details.length > 0) {
    return error.details.map(({ field, message }) => `${field}: ${message}`);
  }
  return [error instanceof Error ? error.message : 'Something went wrong'];
}
