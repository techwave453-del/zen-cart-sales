import { type Profile, type Category, type Product, type Transaction, type TransactionItem } from "../shared/schema";

export interface IStorage {
  // Profiles
  getProfile(id: string): Promise<Profile | undefined>;
  getProfileByUserId(userId: string): Promise<Profile | undefined>;
  createProfile(profile: any): Promise<Profile>;

  // Categories
  getCategories(): Promise<Category[]>;
  createCategory(category: any): Promise<Category>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: any): Promise<Product>;
  updateProduct(id: string, product: Partial<any>): Promise<Product>;

  // Transactions
  getTransactions(): Promise<Transaction[]>;
  createTransaction(transaction: any, items: any[]): Promise<Transaction>;
  updateTransactionStatus(id: string, status: string): Promise<Transaction>;

  // Business Settings
  getBusinessName(): Promise<string>;
  updateBusinessName(name: string): Promise<string>;
}

import { db } from "./db";
import { profiles, categories, products, transactions, transactionItems, businessSettings } from "../shared/schema";
import { eq, desc } from "drizzle-orm";

export class DatabaseStorage implements IStorage {
  async getProfile(id: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
    return profile;
  }

  async getProfileByUserId(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(insertProfile: any): Promise<Profile> {
    const [profile] = await db.insert(profiles).values(insertProfile).returning();
    return profile;
  }

  async getCategories(): Promise<Category[]> {
    const cats = await db.select().from(categories).orderBy(categories.sortOrder);
    if (cats.length === 0) {
      const initialCategories = [
        { name: "Coffee", color: "category-1", icon: "Coffee", sortOrder: 0 },
        { name: "Food", color: "category-2", icon: "Utensils", sortOrder: 1 },
        { name: "Drinks", color: "category-3", icon: "GlassWater", sortOrder: 2 },
      ];
      return await db.insert(categories).values(initialCategories).returning();
    }
    return cats;
  }

  async createCategory(insertCategory: any): Promise<Category> {
    const [category] = await db.insert(categories).values(insertCategory as any).returning();
    return category;
  }

  async getProducts(): Promise<Product[]> {
    const prods = await db.select().from(products);
    if (prods.length === 0) {
      const cats = await this.getCategories();
      const initialProducts = [
        { name: "Espresso", price: "3.50", categoryId: cats[0].id, stock: 100, taxRate: "8.5" },
        { name: "Latte", price: "4.50", categoryId: cats[0].id, stock: 100, taxRate: "8.5" },
        { name: "Sandwich", price: "8.00", categoryId: cats[1].id, stock: 50, taxRate: "8.5" },
      ];
      return await db.insert(products).values(initialProducts).returning();
    }
    return prods;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(insertProduct: any): Promise<Product> {
    const [product] = await db.insert(products).values(insertProduct as any).returning();
    return product;
  }

  async updateProduct(id: string, productUpdate: Partial<any>): Promise<Product> {
    const [product] = await db.update(products).set(productUpdate).where(eq(products.id, id)).returning();
    return product;
  }

  async getTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(transaction: any, items: any[]): Promise<Transaction> {
    return await db.transaction(async (tx) => {
      const [newTransaction] = await tx.insert(transactions).values(transaction).returning();
      for (const item of items) {
        await tx.insert(transactionItems).values({
          ...item,
          transactionId: newTransaction.id,
        });
      }
      return newTransaction;
    });
  }

  async updateTransactionStatus(id: string, status: string): Promise<Transaction> {
    const [transaction] = await db.update(transactions).set({ status }).where(eq(transactions.id, id)).returning();
    return transaction;
  }

  async getBusinessName(): Promise<string> {
    const [settings] = await db.select().from(businessSettings).limit(1);
    if (!settings) {
      const [newSettings] = await db.insert(businessSettings).values({ name: "ZenCart POS" }).returning();
      return newSettings.name;
    }
    return settings.name;
  }

  async updateBusinessName(name: string): Promise<string> {
    const [settings] = await db.select().from(businessSettings).limit(1);
    if (!settings) {
      const [newSettings] = await db.insert(businessSettings).values({ name }).returning();
      return newSettings.name;
    }
    const [updated] = await db.update(businessSettings).set({ name, updatedAt: new Date() }).where(eq(businessSettings.id, settings.id)).returning();
    return updated.name;
  }
  async updateCategory(id: string, categoryUpdate: Partial<any>): Promise<Category> {
    const [category] = await db.update(categories).set(categoryUpdate).where(eq(categories.id, id)).returning();
    return category;
  }
}

export const storage = new DatabaseStorage();
