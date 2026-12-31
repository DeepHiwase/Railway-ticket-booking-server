const ElasticsearchClient = require("../configs/elasticsearch");
const { ES_INDICES } = require("../utils/constants");

/**
 * Searches stations in Elasticsearch by name, code, city, or state.
 */
const searchStations = async (query) => {
  const es = ElasticsearchClient.getInstance();

  const result = await es.search({
    index: ES_INDICES.STATIONS,
    query: query
      ? {
          multi_match: {
            query,
            fields: ["name^2", "code^3", "city", "state"],
            fuzziness: "AUTO",
          },
        }
      : { match_all: {} },
  });

  return result.hits.hits.map((hit) => hit._source);
};

/**
 * Searches trains in Elasticsearch by trainNumber or trainName.
 */
const searchTrains = async (query) => {
  const es = ElasticsearchClient.getInstance();

  const result = await es.search({
    index: ES_INDICES.TRAINS,
    query: query
      ? {
          multi_match: {
            query,
            fields: ["trainNumber^3", "trainName^2", "coachName"],
            fuzziness: "AUTO",
          },
        }
      : { match_all: {} },
  });

  return result.hits.hits.map((hit) => hit._source);
};

module.exports = {
  searchStations,
  searchTrains,
};
