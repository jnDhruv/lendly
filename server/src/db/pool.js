import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseUrl?.includes('localhost') || config.databaseUrl?.includes('127.0.0.1')
    ? false
    : { rejectUnauthorized: false },
});
