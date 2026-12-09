import path from 'path';
import config from '../config';
import { ToughCookieStore } from '../infrastructure/file-cookie-store';
import { AxiosHttpClient } from '../infrastructure/axios-http-client';
// import { ConsoleLogger } from '../infrastructure/console-logger';
import { SessionService } from '../services/session.service';
import { AuthService } from '../services/auth.service';
import { ApiService } from '../services/api.service';
import { CompanyApiClient } from '../infrastructure/company-api.client';
import { AuthApiClient } from '../infrastructure/auth-api.client';
import { CompanyOverviewUseCase } from '../use-cases/company-overview.usecase';
import { WinstonLogger } from '../infrastructure/winston-logger';
import { FileCacheStore } from '../infrastructure/file-cache-store';
import { FrozenAccountsClient } from '../infrastructure/frozen-accounts.client';
import { FrozenAccounstCase } from '../use-cases/frozen-accounts.usecase';

export function createApp() {
  // Infrastructure
  const logDir = path.join(process.cwd(), 'storage', 'logs');
  const logger = new WinstonLogger(logDir);
  const cookieFile = path.join(
    process.cwd(),
    'storage',
    'cookies',
    'session.json',
  );
  const nalogCookieFile = path.join(
    process.cwd(),
    'storage',
    'cookies',
    'nalog.json',
  );
  const store = new ToughCookieStore(cookieFile);
  const nalogStore = new ToughCookieStore(nalogCookieFile);
  const cacheDir = path.join(process.cwd(), 'storage', 'cache');
  const cache = new FileCacheStore(cacheDir, logger);

  const http = new AxiosHttpClient(config.endpoints.baseURL, store, logger);
  const nalogHttp = new AxiosHttpClient(
    config.fa_cfg.nalog_main,
    nalogStore,
    logger,
  );

  // Services
  const session = new SessionService(store, logger);
  const authApiClient = new AuthApiClient(http, {
    loginPath: config.endpoints.login,
    logoutPath: config.endpoints.logout,
  });
  const auth = new AuthService(authApiClient, store, session, logger, {
    baseURL: config.endpoints.baseURL,
    tokenName: config.auth.tokenName,
    username: config.auth.username,
    password: config.auth.password,
  });
  const api = new ApiService(http, auth, cache, logger, {
    enabled: config.cache.enabled,
    ttlMs: config.cache.ttlMs,
    methods: new Set(['GET']),
    excludeUrls: new Set([config.endpoints.check_balance]),
  });

  // Api clients:
  const company = new CompanyApiClient(api, {
    getCard: config.endpoints.get_company_card,
  });


  // Api frozenAccounts:
  const frozenAccounts = new FrozenAccountsClient(
    nalogHttp,
    {
      nalogMainURL: config.fa_cfg.nalog_main,
      frozenAccountsURL: config.fa_cfg.frozen_accounts,
      bikRequested: config.fa_cfg.bik_requested,
    },
    logger,
    nalogStore,
  );

  // Use cases
  const companyOverview = new CompanyOverviewUseCase(company, logger);
  const frozenAccountsCase = new FrozenAccounstCase(frozenAccounts)

  return { logger, api, companyOverview, company, frozenAccounts, frozenAccountsCase };
}
export type App = ReturnType<typeof createApp>;
