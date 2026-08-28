/**
 * storage/db.ts
 *
 * TEK İŞİ: veritabanı erişimini soyutlamak. apiKeys.ts ve raceHistory.ts
 * SADECE bu arayüzü kullanır — SQLite mi Postgres mi kullandığımızı bilmezler.
 * Bugün SQLite ile başlayıp yarın Postgres'e geçmek istersen, sadece bu
 * dosyadaki `sqliteDb` implementasyonunu değiştirirsin, apiKeys.ts ve
 * raceHistory.ts'e HİÇ dokunmazsın.
 */

export interface Db {
  get<T>(table: string, key: string): Promise<T | null>;
  set<T>(table: string, key: string, value: T): Promise<void>;
  delete(table: string, key: string): Promise<void>;
  listByPrefix<T>(table: string, keyPrefix: string): Promise<T[]>;
}

/**
 * Basit SQLite implementasyonu (better-sqlite3 ile). Her "table" aslında
 * tek bir key-value tablosu: (table_name, key, value_json). Bu MVP için
 * yeterince esnek; ölçek büyürse gerçek ilişkisel şemaya geçilebilir —
 * o zaman değişecek tek dosya yine burası olur.
 */
class SqliteDb implements Db {
  private sqlite: import("better-sqlite3").Database;

  constructor(filePath: string) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Database = require("better-sqlite3");
    this.sqlite = new Database(filePath);
    this.sqlite.exec(`
      CREATE TABLE IF NOT EXISTS kv (
        table_name TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (table_name, key)
      );
    `);
  }

  async get<T>(table: string, key: string): Promise<T | null> {
    const row = this.sqlite
      .prepare("SELECT value FROM kv WHERE table_name = ? AND key = ?")
      .get(table, key) as { value: string } | undefined;
    return row ? (JSON.parse(row.value) as T) : null;
  }

  async set<T>(table: string, key: string, value: T): Promise<void> {
    this.sqlite
      .prepare(
        "INSERT INTO kv (table_name, key, value) VALUES (?, ?, ?) " +
          "ON CONFLICT(table_name, key) DO UPDATE SET value = excluded.value",
      )
      .run(table, key, JSON.stringify(value));
  }

  async delete(table: string, key: string): Promise<void> {
    this.sqlite.prepare("DELETE FROM kv WHERE table_name = ? AND key = ?").run(table, key);
  }

  async listByPrefix<T>(table: string, keyPrefix: string): Promise<T[]> {
    const rows = this.sqlite
      .prepare("SELECT value FROM kv WHERE table_name = ? AND key LIKE ?")
      .all(table, `${keyPrefix}%`) as { value: string }[];
    return rows.map((r) => JSON.parse(r.value) as T);
  }
}

let dbInstance: Db | null = null;

/** Tüm uygulama boyunca tek bir DB bağlantısı kullanır (singleton). */
export function getDb(): Db {
  if (!dbInstance) {
    dbInstance = new SqliteDb(process.env.PODYUM_DB_PATH ?? "./data/podyum.sqlite");
  }
  return dbInstance;
}
