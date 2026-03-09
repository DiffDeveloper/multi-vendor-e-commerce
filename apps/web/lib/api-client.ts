const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const ACCESS_TOKEN_KEY = "mvc_access_token";
export const AUTH_CHANGED_EVENT = "mvc-auth-changed";

let inMemoryAccessToken = "";

type RequestOptions = {
  auth?: boolean;
};

type TokenUpdateOptions = {
  silent?: boolean;
};

type ApiErrorPayload = {
  message?: string | string[];
};

function isBrowser() {
  return typeof window !== "undefined";
}

function emitAuthChanged() {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

function getStoredAccessToken() {
  if (inMemoryAccessToken) {
    return inMemoryAccessToken;
  }

  if (!isBrowser()) {
    return "";
  }

  const token = window.localStorage.getItem(ACCESS_TOKEN_KEY) ?? "";
  inMemoryAccessToken = token;
  return token;
}

export function hasAccessToken() {
  return getStoredAccessToken().length > 0;
}

export function setAccessToken(token: string, options?: TokenUpdateOptions) {
  inMemoryAccessToken = token;
  if (!isBrowser()) {
    return;
  }
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  if (!options?.silent) {
    emitAuthChanged();
  }
}

export function clearAccessToken(options?: TokenUpdateOptions) {
  inMemoryAccessToken = "";
  if (!isBrowser()) {
    return;
  }
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  if (!options?.silent) {
    emitAuthChanged();
  }
}

let refreshRequest: Promise<string> | null = null;

async function parseError(response: Response): Promise<Error> {
  let payload: ApiErrorPayload | null = null;
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    payload = null;
  }

  const message = payload?.message;
  if (Array.isArray(message)) {
    return new Error(message.join(", "));
  }

  if (typeof message === "string" && message.length > 0) {
    return new Error(message);
  }

  return new Error(`API request failed: ${response.status}`);
}

async function refreshAccessToken() {
  if (refreshRequest) {
    return refreshRequest;
  }

  refreshRequest = (async () => {
    const response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      clearAccessToken({ silent: true });
      return "";
    }

    const data = (await response.json()) as { accessToken?: string };
    const newToken = data.accessToken ?? "";

    if (newToken) {
      setAccessToken(newToken, { silent: true });
    }

    return newToken;
  })();

  try {
    return await refreshRequest;
  } finally {
    refreshRequest = null;
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: RequestOptions,
  allowRefresh = true,
): Promise<T> {
  const headers = new Headers(init?.headers);
  let hasAuthHeader = false;
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (options?.auth) {
    const token = getStoredAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
      hasAuthHeader = true;
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  if (
    response.status === 401 &&
    options?.auth &&
    allowRefresh &&
    hasAuthHeader
  ) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      return request<T>(path, init, options, false);
    }
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payloadText = await response.text();
  if (!payloadText) {
    return undefined as T;
  }

  try {
    return JSON.parse(payloadText) as T;
  } catch {
    throw new Error(`API returned invalid JSON: ${response.status}`);
  }
}

export function apiGet<T>(path: string, options?: RequestOptions) {
  return request<T>(path, { method: "GET" }, options);
}

export function apiPost<T, B = unknown>(
  path: string,
  body?: B,
  options?: RequestOptions,
) {
  return request<T>(
    path,
    {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    options,
  );
}

export function apiPut<T, B = unknown>(
  path: string,
  body?: B,
  options?: RequestOptions,
) {
  return request<T>(
    path,
    {
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    options,
  );
}

export function apiPatch<T, B = unknown>(
  path: string,
  body?: B,
  options?: RequestOptions,
) {
  return request<T>(
    path,
    {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    options,
  );
}

export function apiDelete<T>(path: string, options?: RequestOptions) {
  return request<T>(path, { method: "DELETE" }, options);
}
