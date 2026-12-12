export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export function getServerApiUrls(): string[] {
  const urls: string[] = [];
  if (process.env.INTERNAL_API_URL) {
    urls.push(process.env.INTERNAL_API_URL.replace(/\/+$/, ""));
  }
  urls.push("http://127.0.0.1:5000/api");
  if (!urls.includes(API_BASE_URL)) {
    urls.push(API_BASE_URL);
  }
  return urls;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: Record<string, unknown>
  ) {
    super(message);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!res.ok) {
    const message =
      typeof payload.error === "string"
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message, payload);
  }

  return payload as T;
}
