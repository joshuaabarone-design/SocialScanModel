import type { SearchResult, InsertSearchResult } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createSearchResult(result: InsertSearchResult): Promise<SearchResult>;
  getSearchResult(id: string): Promise<SearchResult | undefined>;
  getAllSearchResults(): Promise<SearchResult[]>;
}

export class MemStorage implements IStorage {
  private searchResults: Map<string, SearchResult>;

  constructor() {
    this.searchResults = new Map();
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
}

export const storage = new MemStorage();
