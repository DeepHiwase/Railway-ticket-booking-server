const KafkaClient = require("../../utils/kafka");
const ElasticsearchClient = require("../../configs/elasticsearch");
const PrismaDB = require("../../configs/prisma");
const logger = require("../../configs/logger");
const { TOPICS, ES_INDICES } = require("../../utils/constants");

/**
 * Singleton Kafka consumer that syncs admin domain events into Elasticsearch.
 */
class SearchConsumer {
  static instance = null;

  constructor() {
    if (SearchConsumer.instance) {
      return SearchConsumer.instance;
    }

    this.consumer = null;
    SearchConsumer.instance = this;
  }

  static getInstance() {
    if (!SearchConsumer.instance) {
      SearchConsumer.instance = new SearchConsumer();
    }
    return SearchConsumer.instance;
  }

  async indexDocument(index, id, document) {
    const es = ElasticsearchClient.getInstance();
    await es.index({
      index,
      id,
      document,
      refresh: true,
    });
  }

  async deleteDocument(index, id) {
    const es = ElasticsearchClient.getInstance();
    try {
      await es.delete({ index, id, refresh: true });
    } catch (error) {
      if (error?.meta?.statusCode !== 404) {
        throw error;
      }
    }
  }

  async logSync(topic, entityId, status) {
    try {
      const db = PrismaDB.getInstance();
      await db.orm.public.SearchSyncLog.create({
        topic,
        entityId: String(entityId),
        status,
      });
    } catch (error) {
      logger.warn(`Failed to write SearchSyncLog for ${topic}:`, error.message);
    }
  }

  async handleEvent(topic, payload) {
    switch (topic) {
      case TOPICS.STATION_CREATED:
      case TOPICS.STATION_UPDATED:
        await this.indexDocument(ES_INDICES.STATIONS, payload.id, payload);
        await this.logSync(topic, payload.id, "INDEXED");
        break;
      case TOPICS.STATION_DELETED:
        await this.deleteDocument(ES_INDICES.STATIONS, payload.id);
        await this.logSync(topic, payload.id, "DELETED");
        break;

      case TOPICS.TRAIN_CREATED:
      case TOPICS.TRAIN_UPDATED:
        await this.indexDocument(ES_INDICES.TRAINS, payload.id, payload);
        await this.logSync(topic, payload.id, "INDEXED");
        break;
      case TOPICS.TRAIN_DELETED:
        await this.deleteDocument(ES_INDICES.TRAINS, payload.id);
        await this.logSync(topic, payload.id, "DELETED");
        break;

      case TOPICS.ROUTE_CREATED:
      case TOPICS.ROUTE_UPDATED:
        if (payload.trainId) {
          const es = ElasticsearchClient.getInstance();
          await es.update({
            index: ES_INDICES.TRAINS,
            id: payload.trainId,
            doc: { route: payload },
            doc_as_upsert: true,
            refresh: true,
          });
          await this.logSync(topic, payload.trainId, "INDEXED");
        }
        break;

      case TOPICS.SCHEDULE_CREATED:
      case TOPICS.SCHEDULE_UPDATED:
        await this.indexDocument(ES_INDICES.SCHEDULES, payload.id, payload);
        await this.logSync(topic, payload.id, "INDEXED");
        break;
      case TOPICS.SCHEDULE_DELETED:
        await this.deleteDocument(ES_INDICES.SCHEDULES, payload.id);
        await this.logSync(topic, payload.id, "DELETED");
        break;

      default:
        logger.warn(`Unhandled topic in SearchConsumer: ${topic}`);
    }
  }

  async start() {
    this.consumer = await KafkaClient.getConsumer();
    logger.info("SearchConsumer connected to Kafka");

    await this.consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value ? message.value.toString() : null;
          if (!rawValue) {
            logger.warn(`Empty Kafka message on topic "${topic}"`);
            return;
          }

          const payload = JSON.parse(rawValue);
          logger.debug(`SearchConsumer received "${topic}"`, {
            partition,
            offset: message.offset,
          });

          await this.handleEvent(topic, payload);
        } catch (error) {
          logger.error(`Error syncing Kafka event "${topic}" to Elasticsearch:`, {
            error: error.message,
            stack: error.stack,
            partition,
            offset: message.offset,
          });
        }
      },
    });
  }
}

module.exports = SearchConsumer.getInstance();
