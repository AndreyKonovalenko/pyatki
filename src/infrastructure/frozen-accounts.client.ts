import type { HttpClient, Logger } from '../models/ports';
import type { ToughCookieStore } from './file-cookie-store';

export interface FrozenAccountRow {
  NOMER: string;
  DATA: string;
  IFNS: string;
  NAIM: string;
}

export interface FrozenAccountsResult {
  inn: string;
  name: string | null;
  rows: FrozenAccountRow[];
  hasActiveBloks: boolean;
}

export interface FrozenAccountsConfig {
  nalogMainURL: string;
  frozenAccountsURL: string;
  bikRequested: string;
}

export class FrozenAccountsClient {
  constructor(
    private http: HttpClient,
    private cfg: FrozenAccountsConfig,
    private logger: Logger,
    private cookieStore: ToughCookieStore,
  ) {}

  async findByInn(inn: string): Promise<FrozenAccountsResult> {
    // Step 1 — clear old cookies
    this.logger.info(`🧹 Clear old cookies`);
    await this.cookieStore.clear();
    // Step 2 — establish session (cookies stored by the HTTP client's jar)
    this.logger.info(`🔍 Frozen accounts: establishing session for INN ${inn}`);
    await this.http.get(this.cfg.nalogMainURL);

    // Step 3 - POST form-encoded payload with tehs session cookies
    const payload: Record<string, string> = {
      requestType: 'FINDPRS',
      innPRS: inn,
      bikPRS: this.cfg.bikRequested,
      fileName: '',
      bik: '',
      kodTU: '',
      dateSFN: '',
      bikAFN: '',
      dateAFN: '',
      fileNameED: '',
      captcha: '',
      captchaToken: '',
    };

    const USER_AGENTS = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:126.0) Gecko/20100101 Firefox/126.0',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
    ];

    const userAgent =
      USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

    const data = await this.http.postForm<{ rows?: FrozenAccountRow[] }>(
      this.cfg.frozenAccountsURL,
      payload,
      {
        headers: {
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
          'user-agent': userAgent,
        },
      },
    );

    const rows = data?.rows ?? [];
    return {
      inn,
      name: rows[0]?.NAIM ?? null,
      rows,
      hasActiveBloks: rows.length > 0,
    };
  }
}
