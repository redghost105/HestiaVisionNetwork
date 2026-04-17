import 'dotenv/config';
import { initSchema, db } from './db.js';

initSchema();
console.log('Database initialized at', db.name);
