import * as fs from "fs";
import * as path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const AGENT_CONFIG_FILE = "agent-config.json";
const SOURCES_CACHE_FILE = "sources-cache.json";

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
    console.log(`✅ Agent config saved to: ${filePath}`);
    return true;
  } catch (error) {
    console.error("Error saving agent config:", error);
    return false;
  }
}

export async function getSourcesCacheFromReplitStorage(
  filename: string = SOURCES_CACHE_FILE
): Promise<any | null> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    
    if (!fs.existsSync(filePath)) {
      console.log("No sources cache found");
      return null;
    }

    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.log("Error reading sources cache:", error);
    return null;
  }
}

export async function saveSourcesCacheToReplitStorage(
  sourcesCache: any,
  filename: string = SOURCES_CACHE_FILE
): Promise<boolean> {
  try {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    
    fs.writeFileSync(filePath, JSON.stringify(sourcesCache, null, 2), "utf-8");
    console.log(`✅ Sources cache saved to: ${filePath}`);
    return true;
  } catch (error) {
    console.error("Error saving sources cache:", error);
    return false;
  }
}
