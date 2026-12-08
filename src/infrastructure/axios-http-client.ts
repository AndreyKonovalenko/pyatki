import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { HttpCookieAgent, HttpsCookieAgent } from 'http-cookie-agent/http';
import { CookieJar } from 'tough-cookie';
import type {
  HttpClient,
  RequestConfig,
  JsonBody,
  Logger,
} from '../models/ports';
import { HttpError } from '../models/error';
import { ToughCookieStore } from './file-cookie-store';

// Extend Axios config with our metadata
interface RequestWithMetadata extends InternalAxiosRequestConfig {
  metadata?: { start: number };
}

export class AxiosHttpClient implements HttpClient {
  private api: AxiosInstance;

  constructor(
    baseURL: string,
    cokiesStore: ToughCookieStore,
    private logger: Logger,
  ) {
    const jar = cokiesStore.getJar() as CookieJar;

    // Create the agents that handle cookie storage
    const httpAgent = new HttpCookieAgent({ cookies: { jar } });
    const httpsAgent = new HttpsCookieAgent({ cookies: { jar } });

    //Create the Axios instance directly with agents
    this.api = axios.create({
      baseURL,
      httpAgent,
      httpsAgent,
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    this.setupLogging();
  }

  private setupLogging(): void {
    // ── Request interceptor ──────────────────────────────────
    this.api.interceptors.request.use((config: RequestWithMetadata) => {
      config.metadata = { start: Date.now() };
      const method = config.method?.toUpperCase() ?? 'GET';
      const url = config.url ?? '';
      this.logger.info(`→ OUTBOUND ${method} ${url} `);
      return config;
    });

    // ── Response interceptor (success) ───────────────────────
    this.api.interceptors.response.use(
      response => {
        const start = (response.config as RequestWithMetadata).metadata?.start;
        const duration = start ? Date.now() - start : 0;
        const method = response.config.method?.toUpperCase() ?? 'GET';
        const url = response.config.url ?? '';
        this.logger.info(
          `← OUTBOUND ${response.status} ${method} ${url} (${duration}ms)`,
        );
        return response;
      },
      // ── Response interceptor (error) ───────────────────────
      error => {
        const config = error.config as RequestWithMetadata | undefined;
        const start = config?.metadata?.start;
        const duration = start ? Date.now() - start : 0;
        const status = error.response?.status ?? 0;
        const method = config?.method?.toUpperCase() ?? 'GET';
        const url = config?.url ?? '';
        console.log(error);
        const message = error.message ?? 'Unknown error';
        this.logger.error(
          `← OUTBOUND ${status} ${method} ${url} (${duration}ms) — ${message}`,
        );
        return Promise.reject(error);
      },
    );
  }
  async get<T>(url: string, cfg?: RequestConfig): Promise<T> {
    return this.call(() => this.api.get<T>(url, cfg));
  }

  async post<T>(url: string, data?: JsonBody, cfg?: RequestConfig): Promise<T> {
    return this.call(() => this.api.post<T>(url, data, cfg));
  }

  async postForm<T>(
    url: string,
    data: Record<string, string>,
    cfg?: RequestConfig,
  ): Promise<T> {
    const body = new URLSearchParams(data).toString();
    return this.call(() =>
      this.api.post<T>(url, body, {
        ...cfg,
        headers: {
          ...cfg?.headers,
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
      }),
    );
  }

  private async call<T>(fn: () => Promise<{ data: T }>): Promise<T> {
    try {
      return (await fn()).data;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        throw new HttpError(err.response?.status ?? 0, err.message);
      }
      throw err;
    }
  }
}
