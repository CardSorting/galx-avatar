/**
 * Bulk operation utilities for vault functionality
 * Centralizes shared operation logic
 */

export interface OperationProgress {
  current: number;
  total: number;
}

/**
 * Execute a bulk operation with progress tracking
 */
export async function executeBulkOperation<T>(
  items: T[],
  operation: (item: T) => Promise<void>,
  onProgress?: (progress: OperationProgress) => void
): Promise<void> {
  for (let i = 0; i < items.length; i++) {
    await operation(items[i]);
    onProgress?.({ current: i + 1, total: items.length });
  }
}

/**
 * Batch execute operations in parallel with progress tracking
 */
export async function executeBulkOperationParallel<T>(
  items: T[],
  operation: (item: T) => Promise<void>,
  batchSize: number = 5,
  onProgress?: (progress: OperationProgress) => void
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(operation));
    onProgress?.({ current: Math.min(i + batchSize, items.length), total: items.length });
  }
}

