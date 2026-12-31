const CONSUME_TOPICS = {
  TRAIN_CREATED: "admin.train.created",
  SCHEDULE_CREATED: "admin.schedule.created",
  SCHEDULE_UPDATED: "admin.schedule.updated",
  SCHEDULE_DELETED: "admin.schedule.deleted",
};

const PRODUCE_TOPICS = {
  SEATS_LOCKED: "inventory.seats.locked",
  SEATS_CONFIRMED: "inventory.seats.confirmed",
  SEATS_RELEASED: "inventory.seats.released",
};

module.exports = {
  CONSUME_TOPICS,
  PRODUCE_TOPICS,
};
