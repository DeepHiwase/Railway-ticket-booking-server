const { Client } = require("@elastic/elasticsearch");

const config = require("./index");
const logger = require("./logger");

/**
 * Singleton wrapper around the Elasticsearch client.
 */
class ElasticsearchClient {
  static instance = null;
  static isConnected = false;

  constructor() {}

  static getInstance() {
    if (!ElasticsearchClient.instance) {
      const clientOptions = {
        node: config.ELASTICSEARCH_NODE,
      };

      if (config.ELASTICSEARCH_API_KEY) {
        clientOptions.auth = { apiKey: config.ELASTICSEARCH_API_KEY };
      } else if (
        config.ELASTICSEARCH_USERNAME &&
        config.ELASTICSEARCH_PASSWORD
      ) {
        clientOptions.auth = {
          username: config.ELASTICSEARCH_USERNAME,
          password: config.ELASTICSEARCH_PASSWORD,
        };
      }

      ElasticsearchClient.instance = new Client(clientOptions);
    }

    return ElasticsearchClient.instance;
  }

  static async connect() {
    try {
      const client = ElasticsearchClient.getInstance();
      await client.ping();
      ElasticsearchClient.isConnected = true;
      logger.info(`Elasticsearch connected at ${config.ELASTICSEARCH_NODE}`);
    } catch (error) {
      ElasticsearchClient.isConnected = false;
      logger.error("Failed to connect to Elasticsearch:", error);
      throw error;
    }
  }
}

module.exports = ElasticsearchClient;
