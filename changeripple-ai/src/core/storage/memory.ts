import type { DashboardData } from "../types";
import type { StorageAdapter } from "./types";

/**
 * In-memory storage adapter. Used by unit tests and as a reference
 * implementation for other adapters. It never mutates the snapshot it
 * was constructed with.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  constructor(private readonly data: DashboardData) {}

  async loadDashboardData(): Promise<DashboardData> {
    return this.data;
  }
}
