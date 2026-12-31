import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    templateDb: process.env.MYSQL_TEMPLATE_DB || 'lbc_shoppulse_tpl',
    sandboxPrefix: 'lbc_sb_',
  },
  limits: {
    maxRowsReturned: 250,
    maxTracePreviewRows: 50,
    queryTimeoutMs: 5000,
    maxSqlLength: 16000,
  },
};
