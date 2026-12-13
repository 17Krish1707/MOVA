/**
 * API Client & Network Helper
 * Centralized HTTP request utility with session cookie credentials, CSRF header, and error handling.
 */

const resolveApiConfig = (): { baseUrl: string; configError: string | null } => {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) {
    if (import.meta.env.PROD) {
      return {
        baseUrl: '',
        configError: 'MOVA API URL is not configured for production (VITE_API_URL).',
      };
    }
    return { baseUrl: 'http://localhost:5000', configError: null };
  }

  if (raw === 'same-origin') {
    return { baseUrl: '', configError: null };
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid protocol');
    }
    return { baseUrl: raw.replace(/\/+$/, ''), configError: null };
  } catch {
    return {
      baseUrl: '',
      configError: 'Invalid MOVA API URL configuration (VITE_API_URL).',
    };
  }
};

const { baseUrl: API_BASE_URL, configError: API_CONFIG_ERROR } = resolveApiConfig();
export { API_BASE_URL };

let inMemoryCsrfToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export const setCsrfToken = (token: string | null): void => {
  inMemoryCsrfToken = token;
};

export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  onUnauthorizedCallback = handler;
};

export class ApiError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data?: unknown;

  constructor(status: number, statusText: string, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;

    // Maintain proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

interface RequestOptions extends RequestInit {
  data?: unknown;
}

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function ensureCsrfToken(): Promise<string | null> {
  if (API_CONFIG_ERROR) return null;
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const payload = (await res.json()) as { csrfToken?: string };
      if (payload.csrfToken) {
        inMemoryCsrfToken = payload.csrfToken;
        return inMemoryCsrfToken;
      }
    }
  } catch {
    // Let the actual request surface network errors
  }
  return null;
}

/**
 * Core fetch wrapper that performs the network request,
 * parses JSON bodies, checks response status, and throws structured ApiErrors.
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  if (API_CONFIG_ERROR) {
    throw new ApiError(0, 'Configuration Error', API_CONFIG_ERROR);
  }
  const { data, headers, ...customConfig } = options;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE_URL}${cleanEndpoint}`;
  const method = (customConfig.method || 'GET').toUpperCase();

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  if (STATE_CHANGING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      requestHeaders['X-CSRF-Token'] = token;
    }
  }

  const config: RequestInit = {
    ...customConfig,
    method,
    credentials: 'include',
    headers: requestHeaders,
    body: data !== undefined ? JSON.stringify(data) : customConfig.body,
  };

  const response = await fetch(url, config);

  // fetch() does NOT reject on HTTP 4xx / 5xx errors; we must explicitly check response.ok
  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText || 'Request failed'}`;
    let errorData: unknown = undefined;

    try {
      errorData = await response.json();
      if (typeof errorData === 'object' && errorData !== null) {
        const payload = errorData as { message?: string; error?: string; errors?: string[] };
        if (payload.message) {
          errorMessage = payload.message;
        } else if (payload.error) {
          errorMessage = payload.error;
        } else if (Array.isArray(payload.errors) && payload.errors.length > 0) {
          errorMessage = payload.errors.join(', ');
        }
      }
    } catch {
      // Body was either empty or non-JSON (e.g. HTML 502/504 gateway error), preserve fallback message
    }

    if (
      response.status === 401 &&
      cleanEndpoint !== '/api/auth/login' &&
      cleanEndpoint !== '/api/auth/me'
    ) {
      inMemoryCsrfToken = null;
      onUnauthorizedCallback?.();
    }

    throw new ApiError(response.status, response.statusText, errorMessage, errorData);
  }

  // Handle 204 No Content responses
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return (await response.json()) as T;
}

/**
 * Convenient HTTP method shortcuts for clean and expressive API services.
 */
export const apiClient = {
  get: <T>(endpoint: string, options?: Omit<RequestOptions, 'data' | 'method'>): Promise<T> =>
    apiRequest<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, data?: unknown, options?: Omit<RequestOptions, 'data' | 'method'>): Promise<T> =>
    apiRequest<T>(endpoint, { ...options, method: 'POST', data }),

  patch: <T>(endpoint: string, data?: unknown, options?: Omit<RequestOptions, 'data' | 'method'>): Promise<T> =>
    apiRequest<T>(endpoint, { ...options, method: 'PATCH', data }),

  delete: <T>(endpoint: string, options?: Omit<RequestOptions, 'data' | 'method'>): Promise<T> =>
    apiRequest<T>(endpoint, { ...options, method: 'DELETE' }),
};
