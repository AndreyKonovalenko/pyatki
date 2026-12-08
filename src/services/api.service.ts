import { HttpError } from '../models/error';
import type {
  CacheStore,
  HttpClient,
  JsonBody,
  Logger,
  RequestConfig,
} from '../models/ports';
import { AuthService } from './auth.service';

export interface ApiChacheConfig {
  enabled: boolean;
  ttlMs: number;
  methods: Set<'GET' | 'POST'>;
  excludeUrls?: Set<string>;
}

export class ApiService {
  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private cache: CacheStore,
    private logger: Logger,
    private cacheConfig: ApiChacheConfig = {
      enabled: false,
      ttlMs: 0,
      methods: new Set(['GET']),
      excludeUrls: new Set([]),
    },
  ) {}

  async get<T>(url: string, cfg?: RequestConfig): Promise<T> {
    return this.withAuthAndCache('GET', url, cfg, () =>
      this.http.get<T>(url, cfg),
    );
  }
  async post<T>(url: string, data?: JsonBody, cfg?: RequestConfig): Promise<T> {
    return this.withAuthAndCache('POST', url, cfg, () =>
      this.http.post<T>(url, data, cfg),
    );
  }

  private async withAuthAndCache<T>(
    method: 'GET' | 'POST',
    url: string,
    cfg: RequestConfig | undefined,
    requset: () => Promise<T>,
  ): Promise<T> {
    // 1. Auth alwas first - never serve cached data for an unauthnticated session
    await this.auth.ensureAuthenticated();
    // 2. Cache Lookup
    const casheKey = this.buildCacheKey(method, url, cfg);
    const shouldCache =
      this.cacheConfig.enabled &&
      this.cacheConfig.methods.has(method) &&
      !this.isExcluded(url);
    if (shouldCache) {
      const cached = await this.cache.get(casheKey);
      if (cached !== null) {
        this.logger.info(`💾 Cache hit: ${method} ${url}`);
        try {
          return JSON.parse(cached) as T;
        } catch {
          await this.cache.delete(casheKey);
        }
      } else {
        this.logger.info(`🌐 Cache miss: ${method} ${url}`);
      }
    }

    try {
      const result = await requset();
      if (shouldCache) {
        try {
          await this.cache.set(
            casheKey,
            JSON.stringify(result),
            this.cacheConfig.ttlMs,
          );
        } catch (err) {
          this.logger.warn(`Cache write failed: ${(err as Error).message}`);
        }
      }
      return result;
    } catch (err) {
      if (err instanceof HttpError && err.status === 403) {
        await this.auth.ensureAuthenticated();

        const result = await requset();
        if (shouldCache) {
          try {
            await this.cache.set(
              casheKey,
              JSON.stringify(result),
              this.cacheConfig.ttlMs,
            );
          } catch (e) {
            this.logger.warn(`Cache write failed: ${(e as Error).message}`);
          }
        }
        return result;
      }
      throw err;
    }
  }

  private isExcluded(url: string): boolean {
    if (!this.cacheConfig.excludeUrls) return false;
    for (const element of this.cacheConfig.excludeUrls) {
      if (url === element || url.includes(element)) return true;
    }
    return false;
  }

  private buildCacheKey(
    method: string,
    url: string,
    cfg?: RequestConfig,
  ): string {
    const params = cfg?.params
      ? JSON.stringify(this.sortObject(cfg.params))
      : '';
    return `${method}: ${url}: ${params}`;
  }

  private sortObject(obj: Record<string, unknown>): Record<string, unknown> {
    return Object.keys(obj)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = obj[k];
        return acc;
      }, {});
  }
}
