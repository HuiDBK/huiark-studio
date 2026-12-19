import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

export type VideoStore = Pick<StudioCache, "db" | "all" | "get" | "run" | "tx">;

export class StudioCache {
  readonly db: DatabaseSync;

  constructor(cache: string) {
    const dir = join(cache, "studio");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(join(dir, "index.sqlite"));
  }

  all(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).all(...args);
  }

  get(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).get(...args);
  }

  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args);
  }

  tx<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.db.exec("COMMIT");
      return value;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  close() {
    this.db.close();
  }
}
