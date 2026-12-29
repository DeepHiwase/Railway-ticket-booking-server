const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

const config = require("./index");
const logger = require("./logger");

/**
 * Singleton wrapper around PrismaClient using the PostgreSQL driver adapter (Prisma v7/v8+).
 */
class PrismaDB {
  static instance = null;
  static isConnected = false;

  constructor() {}

  static getInstance() {
    if (!PrismaDB.instance) {
      const adapter = new PrismaPg({
        connectionString: config.DATABASE_URL,
      });

      PrismaDB.instance = new PrismaClient({
        adapter,
        log:
          config.NODE_ENV === "development"
            ? ["query", "warn", "error"]
            : ["warn", "error"],
      });
    }

    return PrismaDB.instance;
  }

  static async connect() {
    try {
      const client = PrismaDB.getInstance();
      await client.$connect();
      PrismaDB.isConnected = true;
      logger.info("Prisma connected to PostgreSQL");
    } catch (error) {
      PrismaDB.isConnected = false;
      logger.error("Failed to connect Prisma to PostgreSQL:", error);
      throw error;
    }
  }

  static async disconnect() {
    if (PrismaDB.instance) {
      await PrismaDB.instance.$disconnect();
      PrismaDB.isConnected = false;
      logger.info("Prisma disconnected from PostgreSQL");
    }
  }
}

module.exports = PrismaDB;
