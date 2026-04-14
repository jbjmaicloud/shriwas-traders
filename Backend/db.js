import mysql from "mysql2/promise";

/**
 * PRODUCTION-GRADE AZURE MYSQL CONNECTION POOL
 * - SSL enforced (Azure requirement)
 * - KeepAlive enabled
 * - Idle timeout safe
 * - Stable under load
 */

export const db = mysql.createPool({
  host: "svr-securityupdate.mysql.database.azure.com",
  user: "update_master",
  password: "P@ssw0rdIsNOTs@fe!2025",
  database: "shrivas_traders",
  port: 3306,

  /* 🔐 Azure MySQL SSL (MANDATORY) */
  ssl: {
    rejectUnauthorized: true
  },

  /* 🧵 Pool configuration */
  waitForConnections: true,
  connectionLimit: 20,     // safe for Azure MySQL
  queueLimit: 0,

  /* ⏱ Timeouts & keep-alive (VERY IMPORTANT) */
  connectTimeout: 10000,   // 10 seconds
     
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,

  /* 🧠 Numeric safety */
  decimalNumbers: true,
  supportBigNumbers: true,
  bigNumberStrings: false
});
