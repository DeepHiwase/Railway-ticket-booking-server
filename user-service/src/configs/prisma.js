const config = require("./index");
const logger = require("./logger");
const contractJson = require("../generated/contract.json");

/**
 * Singleton wrapper around the Prisma 8 Postgres client (@prisma/orm-postgres).
 */
class PrismaDB {
  static instance = null;
  static isConnected = false;

  constructor() {}

  static async init() {
    if (!PrismaDB.instance) {
      const { default: postgres } = await import("@prisma/orm-postgres/runtime");
      const { contractFromJson } = await import("@prisma/orm-postgres/static");

      const contract = contractFromJson(contractJson);
      PrismaDB.instance = postgres({
        contract,
        url: config.DATABASE_URL,
      });
    }

    return PrismaDB.instance;
  }

  static getInstance() {
    if (!PrismaDB.instance) {
      throw new Error(
        "PrismaDB is not initialized. Call await PrismaDB.connect() at startup first."
      );
    }
    return PrismaDB.instance;
  }

  static async connect() {
    try {
      const client = await PrismaDB.init();
      await client.connect();
      PrismaDB.isConnected = true;
      logger.info("Prisma 8 connected to PostgreSQL");
    } catch (error) {
      PrismaDB.isConnected = false;
      logger.error("Failed to connect Prisma 8 to PostgreSQL:", error);
      throw error;
    }
  }

  static async disconnect() {
    if (PrismaDB.instance && typeof PrismaDB.instance.disconnect === "function") {
      await PrismaDB.instance.disconnect();
      PrismaDB.isConnected = false;
      logger.info("Prisma 8 disconnected from PostgreSQL");
    }
  }
}

module.exports = PrismaDB;
