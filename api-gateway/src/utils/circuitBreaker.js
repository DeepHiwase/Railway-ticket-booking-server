const logger = require("../configs/logger");
const { ServiceUnavailableError } = require("./error");

const STATES = {
  CLOSED: "CLOSED",
  OPEN: "OPEN",
  HALF_OPEN: "HALF_OPEN",
};

/**
 * CircuitBreaker tracks upstream service failures and short-circuits requests when OPEN.
 */
class CircuitBreaker {
  constructor({
    name = "upstream-service",
    failureThreshold = 5,
    resetTimeoutMs = 30000,
    halfOpenMaxAttempts = 2,
  } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
    this.halfOpenMaxAttempts = halfOpenMaxAttempts;

    this.state = STATES.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.pendingProbes = 0;
    this.generation = 0;
    this.nextAttemptTime = null;
  }

  startRequest() {
    if (this.state === STATES.OPEN && Date.now() >= this.nextAttemptTime) {
      this.state = STATES.HALF_OPEN;
      this.successCount = 0;
      this.pendingProbes = 0;
      logger.info(`CircuitBreaker [${this.name}] transitioned to HALF_OPEN`);
    }

    const probing = this.state === STATES.HALF_OPEN;
    if (this.state === STATES.OPEN ||
        (probing && this.pendingProbes + this.successCount >= this.halfOpenMaxAttempts)) {
      throw new ServiceUnavailableError(
        `${this.name} is temporarily unavailable. Please try again later.`
      );
    }

    if (probing) {
      this.pendingProbes += 1;
    }

    const generation = this.generation;
    return (succeeded) => {
      if (generation !== this.generation) {
        return;
      }
      if (probing) {
        this.pendingProbes -= 1;
      }
      if (succeeded === true) {
        this.onSuccess();
      } else if (succeeded === false) {
        this.onFailure();
      }
    };
  }

  onSuccess() {
    if (this.state === STATES.HALF_OPEN) {
      this.successCount += 1;
      if (this.successCount >= this.halfOpenMaxAttempts) {
        this.state = STATES.CLOSED;
        this.failureCount = 0;
        this.successCount = 0;
        this.nextAttemptTime = null;
        logger.info(`CircuitBreaker [${this.name}] recovered -> CLOSED`);
      }
      return;
    }

    if (this.state === STATES.CLOSED) {
      this.failureCount = 0;
    }
  }

  onFailure() {
    this.failureCount += 1;

    if (
      this.state === STATES.HALF_OPEN ||
      this.failureCount >= this.failureThreshold
    ) {
      this.state = STATES.OPEN;
      this.generation += 1;
      this.nextAttemptTime = Date.now() + this.resetTimeoutMs;
      logger.warn(
        `CircuitBreaker [${this.name}] opened after ${this.failureCount} failures (retry after ${this.resetTimeoutMs}ms)`
      );
    }
  }

  getState() {
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      nextAttemptTime: this.nextAttemptTime,
    };
  }
}

module.exports = {
  CircuitBreaker,
  STATES,
};
