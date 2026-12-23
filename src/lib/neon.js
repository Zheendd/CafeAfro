import postgres from 'postgres';

// Neon connection string from spec
const connectionString = process.env.VITE_DATABASE_URL || "postgresql://neondb_owner:npg_xKwiU6cb4LGy@ep-sweet-heart-bnthxggo-pooler.c-10.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

export const sql = postgres(connectionString, { ssl: 'require' });
