import type { SearchResult, InsertSearchResult, SocialConnection, InsertSocialConnection } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createSearchResult(result: InsertSearchResult): Promise<SearchResult>;
  getSearchResult(id: string): Promise<SearchResult | undefined>;
  getAllSearchResults(): Promise<SearchResult[]>;
  
  createSocialConnection(connection: InsertSocialConnection): Promise<SocialConnection>;
  getSocialConnection(id: string): Promise<SocialConnection | undefined>;
  getSocialConnectionByPlatform(platform: string): Promise<SocialConnection | undefined>;
  getAllSocialConnections(): Promise<SocialConnection[]>;
  updateSocialConnection(id: string, updates: Partial<InsertSocialConnection>): Promise<SocialConnection | undefined>;
  deleteSocialConnection(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private searchResults: Map<string, SearchResult>;
  private socialConnections: Map<string, SocialConnection>;

  constructor() {
    this.searchResults = new Map();
    this.socialConnections = new Map();
  }

  async createSearchResult(insertResult: InsertSearchResult): Promise<SearchResult> {
    const id = randomUUID();
    const result: SearchResult = {
      ...insertResult,
      id,
      createdAt: new Date(),
    };
    this.searchResults.set(id, result);
    return result;
  }

  async getSearchResult(id: string): Promise<SearchResult | undefined> {
    return this.searchResults.get(id);
  }

  async getAllSearchResults(): Promise<SearchResult[]> {
    return Array.from(this.searchResults.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async createSocialConnection(insertConnection: InsertSocialConnection): Promise<SocialConnection> {
    const id = randomUUID();
    const connection: SocialConnection = {
      id,
      platform: insertConnection.platform,
      username: insertConnection.username ?? null,
      accessToken: insertConnection.accessToken,
      tokenExpiry: insertConnection.tokenExpiry ?? null,
      refreshToken: insertConnection.refreshToken ?? null,
      profileData: insertConnection.profileData ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.socialConnections.set(id, connection);
    return connection;
  }

  async getSocialConnection(id: string): Promise<SocialConnection | undefined> {
    return this.socialConnections.get(id);
  }

  async getSocialConnectionByPlatform(platform: string): Promise<SocialConnection | undefined> {
    return Array.from(this.socialConnections.values()).find(
      conn => conn.platform === platform
    );
  }

  async getAllSocialConnections(): Promise<SocialConnection[]> {
    return Array.from(this.socialConnections.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async updateSocialConnection(id: string, updates: Partial<InsertSocialConnection>): Promise<SocialConnection | undefined> {
    const existing = this.socialConnections.get(id);
    if (!existing) return undefined;

    const updated: SocialConnection = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.socialConnections.set(id, updated);
    return updated;
  }

  async deleteSocialConnection(id: string): Promise<boolean> {
    return this.socialConnections.delete(id);
  }
}

export const storage = new MemStorage();
