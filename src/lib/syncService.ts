import { apiRequest } from './queryClient';
import {
  getPendingTransactions,
  removePendingTransaction,
  getPendingStockUpdates,
  removePendingStockUpdate,
  saveProducts,
  saveCategories,
  saveTransactions,
  setLastSync,
  getProducts as getLocalProducts,
  getCategories as getLocalCategories,
  type PendingTransaction,
} from './offlineDb';
import type { Product, Category } from "../../shared/schema";
import type { Transaction as DbTransaction } from "../../shared/schema";

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

type SyncListener = (status: SyncStatus, pendingCount: number) => void;
const listeners: Set<SyncListener> = new Set();

let isSyncing = false;
let pendingCount = 0;

export function addSyncListener(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyListeners(status: SyncStatus, count: number) {
  pendingCount = count;
  listeners.forEach(l => l(status, count));
}

export function isOnline(): boolean {
  return navigator.onLine;
}

export async function syncPendingTransactions(): Promise<void> {
  if (isSyncing || !isOnline()) return;

  isSyncing = true;
  notifyListeners('syncing', pendingCount);

  try {
    const pending = await getPendingTransactions();

    for (const txn of pending) {
      const success = await syncSingleTransaction(txn);
      if (success) {
        await removePendingTransaction(txn.id);
        pendingCount = Math.max(0, pendingCount - 1);
        notifyListeners('syncing', pendingCount);
      }
    }

    // Sync pending stock updates
    const stockUpdates = await getPendingStockUpdates();
    for (const update of stockUpdates) {
      const res = await apiRequest('PATCH', `/api/products/${update.productId}`, { stock: update.quantity });
      if (res.ok) {
        await removePendingStockUpdate(update.id);
      }
    }

    notifyListeners('success', pendingCount);
  } catch (error) {
    console.error('Sync error:', error);
    notifyListeners('error', pendingCount);
  } finally {
    isSyncing = false;
  }
}

async function syncSingleTransaction(txn: PendingTransaction): Promise<boolean> {
  try {
    const res = await apiRequest('POST', '/api/transactions', {
      subtotal: txn.subtotal,
      tax: txn.tax,
      discount: txn.discount,
      total: txn.total,
      payment_method: txn.paymentMethod,
      cash_received: txn.cashReceived || null,
      change_amount: txn.cashReceived ? txn.cashReceived - txn.total : null,
      staff_id: txn.profileId,
      status: 'completed',
      items: txn.items.map(item => ({
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_type: item.discount_type,
        discount_value: item.discount_value,
      })),
    });
    return res.ok;
  } catch (error) {
    console.error('Error syncing transaction:', error);
    return false;
  }
}

export async function syncFromServer(): Promise<{
  products: Product[];
  categories: Category[];
  transactions: DbTransaction[];
}> {
  if (!isOnline()) {
    const [products, categories] = await Promise.all([
      getLocalProducts(),
      getLocalCategories(),
    ]);
    return { products: products as any, categories: categories as any, transactions: [] };
  }

  try {
    const [productsRes, categoriesRes, transactionsRes] = await Promise.all([
      fetch('/api/products'),
      fetch('/api/categories'),
      fetch('/api/transactions'),
    ]);

    const products = await productsRes.json();
    const categories = await categoriesRes.json();
    const transactions = await transactionsRes.json();

    // Cache locally
    await Promise.all([
      saveProducts(products),
      saveCategories(categories),
      saveTransactions(transactions),
      setLastSync(Date.now()),
    ]);

    return { products, categories, transactions };
  } catch (error) {
    console.error('Error syncing from server:', error);
    const [products, categories] = await Promise.all([
      getLocalProducts(),
      getLocalCategories(),
    ]);
    return { products: products as any, categories: categories as any, transactions: [] };
  }
}

export async function updatePendingCount(): Promise<number> {
  const pending = await getPendingTransactions();
  pendingCount = pending.length;
  notifyListeners('idle', pendingCount);
  return pendingCount;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    syncPendingTransactions();
    syncFromServer();
  });
}

