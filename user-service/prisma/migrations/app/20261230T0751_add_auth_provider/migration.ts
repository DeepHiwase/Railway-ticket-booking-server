#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/5d145a29072a937ea3b89bfe9aa0c87c20274c471df3a3ffc5bf729374c95f56/contract';
import startContract from '../../snapshots/5d145a29072a937ea3b89bfe9aa0c87c20274c471df3a3ffc5bf729374c95f56/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/fe688fe6175faf1a53cb669d240b7c5951f6db279c109ee41fb901edaf1763f5/contract';
import endContract from '../../snapshots/fe688fe6175faf1a53cb669d240b7c5951f6db279c109ee41fb901edaf1763f5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'AuthProvider',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('provider', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('providerId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.dropNotNull({ schema: 'public', table: 'User', column: 'password' }),
      this.addUnique({
        schema: 'public',
        table: 'AuthProvider',
        constraint: 'AuthProvider_provider_providerId_key',
        columns: ['provider', 'providerId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AuthProvider',
        constraint: 'AuthProvider_userId_provider_key',
        columns: ['userId', 'provider'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuthProvider',
        index: 'AuthProvider_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuthProvider',
        foreignKey: {
          name: 'AuthProvider_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
