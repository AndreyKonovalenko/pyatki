import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { CacheStore, Logger } from '../models/ports';

interface CacheEntry {
  key: string;
  value: string;
  expiresAt: number | null;
}

export class FileCacheStore implements CacheStore {
  constructor(
    private dir: string,
    private logger: Logger,
  ) {
    fs.mkdirSync(dir, { recursive: true });
  }

  private fileFor(key: string): string {
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    // Nested dirs: storage/cache/a3/f5/rest.json  (avoids 10k files in one folder)
    const sub = path.join(this.dir, hash.slice(0, 2), hash.slice(2, 4));
    fs.mkdirSync(sub, { recursive: true });
    return path.join(sub, `${hash.slice(4)}.json`);
  }

  async get(key: string): Promise<string | null> {
    const file = this.fileFor(key);
    if (!fs.existsSync(file)) return null;

    let entry: CacheEntry;
    try {
      entry = JSON.parse(fs.readFileSync(file, 'utf8')) as CacheEntry;
    } catch {
      this.logger.warn(`Chashe: corrupted file for key="${key}", deleting`);
      try {
        fs.unlinkSync(file);
      } catch {
        /*ignore*/
      }
      return null;
    }

    if (entry.expiresAt !== null && Date.now() > entry.expiresAt) {
      try {
        fs.unlinkSync(file);
      } catch {
        /*ignore*/
      }
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttllMs?: number): Promise<void> {
    const entry: CacheEntry = {
      key,
      value,
      expiresAt: ttllMs ? Date.now() + ttllMs : null,
    };
    const file = this.fileFor(key);
    const tmp = `${file}.tmp`;

    try {
      fs.writeFileSync(tmp, JSON.stringify(entry));
      fs.renameSync(tmp, file);
    } catch (err) {
      try {
        fs.unlinkSync(tmp);
      } catch {
        /*ignore*/
      }
      this.logger.error(
        `Cache: write failed for key="${key}": ${(err as Error).message}`,
      );
    }
  }

  async delete(key: string): Promise<void> {
    try {
      fs.unlinkSync(this.fileFor(key));
    } catch {
      /*inogre missing*/
    }
  }

  async clear(): Promise<void> {
    if (!fs.existsSync(this.dir)) return;
    fs.rmSync(this.dir, { recursive: true, force: true });
    fs.mkdirSync(this.dir, { recursive: true });
  }

  /** Remove files not modified in `maxAgeMs` — call once at startup. */
  async cleanup(maxAgeMs = 24 * 60 * 60 * 1000): Promise<void> {
    if (!fs.existsSync(this.dir)) return;
    const cutoff = Date.now() - maxAgeMs;
    const walk = (dir: string) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) walk(full);
        else if (stat.mtimeMs < cutoff) {
          try {
            fs.unlinkSync(full);
          } catch {
            /* ignore */
          }
        }
      }
    };
    walk(this.dir);
  }
}
