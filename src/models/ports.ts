import type { SessionCookie } from './session.model';

export interface CookieStore {
  hasFile(): boolean;
  getCookies(baseURL: string): Promise<SessionCookie[]>;
  clear(): Promise<void>;
}

export interface RequestConfig {
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
}

export interface HttpClient {
  get<T>(url: string, cfg?: RequestConfig): Promise<T>;
  post<T>(url: string, data?: unknown, cfg?: RequestConfig): Promise<T>;
  postForm<T>(
    url: string,
    data: Record<string, string>,
    cfg?: RequestConfig,
  ): Promise<T>;
}

export type JsonBody = Record<string, unknown> | unknown[];

export interface Logger {
  debug(msg: string): void;
  info(msg: string): void;
  warn(msg: string): void;
  error(msg: string, err?: unknown): void;
}

export interface CacheStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttllMs?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
}
