const TOPICS = {
  TRAIN_CREATED: "admin.train.created",
  TRAIN_UPDATED: "admin.train.updated",
  TRAIN_DELETED: "admin.train.deleted",
  STATION_CREATED: "admin.station.created",
  STATION_UPDATED: "admin.station.updated",
  STATION_DELETED: "admin.station.deleted",
  ROUTE_CREATED: "admin.route.created",
  ROUTE_UPDATED: "admin.route.updated",
  ROUTE_DELETED: "admin.route.deleted",
  SCHEDULE_CREATED: "admin.schedule.created",
  SCHEDULE_UPDATED: "admin.schedule.updated",
  SCHEDULE_DELETED: "admin.schedule.deleted",
};

const ES_INDICES = {
  STATIONS: "stations",
  TRAINS: "trains",
  SCHEDULES: "schedules",
  ROUTES: "routes",
};

module.exports = {
  TOPICS,
  ES_INDICES,
};
