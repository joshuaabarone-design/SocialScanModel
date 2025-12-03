import * as fs from "fs";
import * as path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const AGENT_CONFIG_FILE = "agent-config.json";
const LATEST_RESULT_FILE = "latest-result.json";
const RESULTS_HISTORY_FILE = "results-history.json";

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export async function getAgentConfigFromReplitStorage(
  filename: string = AGENT_CONFIG_FILE
): Promise<string | null> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    
    if (!fs.existsSync(filePath)) {
      console.log(`Agent config not found: ${filePath}`);
      return null;
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return content;
  } catch (error) {
    console.error("Error reading agent config:", error);
    return null;
  }
}

export async function saveAgentConfigToReplitStorage(
  config: string,
  filename: string = AGENT_CONFIG_FILE
): Promise<boolean> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    
    fs.writeFileSync(filePath, config, "utf-8");
    console.log(`Agent config saved to: ${filePath}`);
    return true;
  } catch (error) {
    console.error("Error saving agent config:", error);
    return false;
  }
}

// Output file storage for chaining to other agent apps
export interface OutputResult {
  id: string;
  profileDefinition: string;
  targetType: string;
  targetName: string;
  results: any;
  timestamp: string;
  agentName?: string;
}

export async function saveLatestResultToFile(result: OutputResult): Promise<boolean> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, LATEST_RESULT_FILE);
    
    fs.writeFileSync(filePath, JSON.stringify(result, null, 2), "utf-8");
    console.log(`Latest result saved to: ${filePath}`);
    
    // Also append to history
    await appendToResultsHistory(result);
    
    return true;
  } catch (error) {
    console.error("Error saving latest result:", error);
    return false;
  }
}

export async function getLatestResultFromFile(): Promise<OutputResult | null> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, LATEST_RESULT_FILE);
    
    if (!fs.existsSync(filePath)) {
      return null;
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Error reading latest result:", error);
    return null;
  }
}

async function appendToResultsHistory(result: OutputResult): Promise<void> {
  try {
    const filePath = path.join(DATA_DIR, RESULTS_HISTORY_FILE);
    
    let history: OutputResult[] = [];
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      history = JSON.parse(content);
    }
    
    // Add new result at the beginning
    history.unshift(result);
    
    // Keep only last 100 results
    if (history.length > 100) {
      history = history.slice(0, 100);
    }
    
    fs.writeFileSync(filePath, JSON.stringify(history, null, 2), "utf-8");
  } catch (error) {
    console.error("Error appending to results history:", error);
  }
}

export async function getResultsHistoryFromFile(): Promise<OutputResult[]> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, RESULTS_HISTORY_FILE);
    
    if (!fs.existsSync(filePath)) {
      return [];
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Error reading results history:", error);
    return [];
  }
}
