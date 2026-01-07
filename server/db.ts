import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "../shared/schema";

// Create or open a local SQLite file (it will be created if missing)
const sqlite = new Database("sqlite.db");

// Initialize Drizzle with SQLite
export const db = drizzle(sqlite, { schema });
