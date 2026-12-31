#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2b4159f7d278c8926e6e412dead958c7c07d99136da55e98608085cdc207ae0a/contract';
import endContract from '../../snapshots/2b4159f7d278c8926e6e412dead958c7c07d99136da55e98608085cdc207ae0a/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'route_stations',
        columns: [
          col('arrivalTime', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('departureTime', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('distanceFromOrigin', 'float8', {
            notNull: true,
            codecRef: { codecId: 'pg/float8@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('routeId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sequenceNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('stationId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'routes',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('trainId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'schedules',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('departureDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('trainId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'schedules_status_check_6e8946fd',
            sql`"status" IN ('ACTIVE', 'CANCELLED', 'COMPLETED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'seats',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('price', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('seatNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('seatType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('trainId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'seats_seatType_check_e7dabf35',
            sql`"seatType" IN ('LOWER', 'MIDDLE', 'UPPER', 'SIDE_UPPER', 'SIDE_LOWER')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'stations',
        columns: [
          col('city', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('state', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'trains',
        columns: [
          col('coachName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('totalSeats', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('trainName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('trainNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'route_stations',
        constraint: 'route_stations_routeId_sequenceNumber_key',
        columns: ['routeId', 'sequenceNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'route_stations',
        constraint: 'route_stations_routeId_stationId_key',
        columns: ['routeId', 'stationId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'routes',
        constraint: 'routes_trainId_key',
        columns: ['trainId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'schedules',
        constraint: 'schedules_trainId_departureDate_key',
        columns: ['trainId', 'departureDate'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'seats',
        constraint: 'seats_trainId_seatNumber_key',
        columns: ['trainId', 'seatNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'stations',
        constraint: 'stations_code_key',
        columns: ['code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'trains',
        constraint: 'trains_trainNumber_key',
        columns: ['trainNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'route_stations',
        index: 'route_stations_routeId_idx_91ae2fd6',
        columns: ['routeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'route_stations',
        index: 'route_stations_stationId_idx_0626a60c',
        columns: ['stationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'schedules',
        index: 'schedules_trainId_idx_6fd34429',
        columns: ['trainId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'seats',
        index: 'seats_trainId_idx_6fd34429',
        columns: ['trainId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stations',
        index: 'stations_name_idx_ce87e6ba',
        columns: ['name'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'route_stations',
        foreignKey: {
          name: 'route_stations_routeId_fkey',
          columns: ['routeId'],
          references: { schema: 'public', table: 'routes', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'route_stations',
        foreignKey: {
          name: 'route_stations_stationId_fkey',
          columns: ['stationId'],
          references: { schema: 'public', table: 'stations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'routes',
        foreignKey: {
          name: 'routes_trainId_fkey',
          columns: ['trainId'],
          references: { schema: 'public', table: 'trains', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'schedules',
        foreignKey: {
          name: 'schedules_trainId_fkey',
          columns: ['trainId'],
          references: { schema: 'public', table: 'trains', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'seats',
        foreignKey: {
          name: 'seats_trainId_fkey',
          columns: ['trainId'],
          references: { schema: 'public', table: 'trains', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
