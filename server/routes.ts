import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { profiles } from "../shared/schema";
import { eq } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/products", async (_req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.get("/api/categories", async (_req, res) => {
    const categories = await storage.getCategories();
    res.json(categories);
  });

  app.get("/api/transactions", async (_req, res) => {
    const transactions = await storage.getTransactions();
    res.json(transactions);
  });

  app.post("/api/transactions", async (req, res) => {
    const { items, ...transactionData } = req.body;
    const transaction = await storage.createTransaction(transactionData, items);
    res.json(transaction);
  });

  app.patch("/api/transactions/:id/status", async (req, res) => {
    const transaction = await storage.updateTransactionStatus(req.params.id, req.body.status);
    res.json(transaction);
  });

  app.get("/api/profiles", async (_req, res) => {
    // For demo/admin page, get all profiles
    const allProfiles = await db.select().from(profiles);
    res.json(allProfiles);
  });

  app.patch("/api/profiles/:id/role", async (req, res) => {
    const { role } = req.body;
    const [profile] = await db.update(profiles).set({ role }).where(eq(profiles.id, req.params.id)).returning();
    res.json(profile);
  });

  app.patch("/api/products/:id", async (req, res) => {
    const product = await storage.updateProduct(req.params.id, req.body);
    res.json(product);
  });

  app.post("/api/products", async (req, res) => {
    const product = await storage.createProduct(req.body);
    res.json(product);
  });

  app.post("/api/products/import", async (req, res) => {
    const { products: items } = req.body;
    const results = [];
    for (const item of items) {
      // Cast item to any to bypass Drizzle's strict type checking for insert values
      const product = await storage.createProduct(item as any);
      results.push(product);
    }
    res.json(results);
  });

  app.post("/api/categories", async (req, res) => {
    const category = await storage.createCategory(req.body);
    res.json(category);
  });

  app.patch("/api/categories/:id", async (req, res) => {
    const category = await storage.updateCategory(req.params.id, req.body);
    res.json(category);
  });

  app.get("/api/business-name", async (_req, res) => {
    const name = await storage.getBusinessName();
    res.json({ name });
  });

  app.patch("/api/business-name", async (req, res) => {
    const { name } = req.body;
    const updatedName = await storage.updateBusinessName(name);
    res.json({ name: updatedName });
  });

  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    // Special case for admin login
    if (email === "admin@zencart.com") {
      const [admin] = await db.select().from(profiles).where(eq(profiles.name, "Admin User")).limit(1);
      if (admin) {
        return res.json({ id: admin.userId, email: "admin@zencart.com", name: admin.name });
      }
    }
    // For demo purposes, allow any login as staff
    res.json({ id: "11111111-1111-1111-1111-111111111111", email, name: "Staff User" });
  });

  app.post("/api/signup", async (req, res) => {
    const { email, name, role } = req.body;
    const profile = await storage.createProfile({
      userId: "1", // Mock userId
      name,
      role
    });
    res.json(profile);
  });

  app.post("/api/logout", (req, res) => {
    res.json({ success: true });
  });

  const httpServer = createServer(app);
  return httpServer;
}
