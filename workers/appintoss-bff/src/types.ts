export interface Env {
  API_BASE_URL: string;
  ALLOWED_ORIGINS: string;
  REQUEST_TIMEOUT_MS?: string;
  CACHE_TTL_SECONDS?: string;
  CF_ACCESS_CLIENT_ID?: string;
  CF_ACCESS_CLIENT_SECRET?: string;
}

export interface ResponseCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export interface WorkerRuntime {
  cache: ResponseCache;
  fetch(request: Request): Promise<Response>;
}
