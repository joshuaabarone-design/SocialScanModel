import { Storage } from "@google-cloud/storage";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

function getBucketAndPath(): { bucketName: string; objectPath: string } {
  const configDir = process.env.AGENT_CONFIG_DIR || "";
  if (!configDir) {
    throw new Error(
      "AGENT_CONFIG_DIR not set. Create a bucket in 'Object Storage' " +
      "tool and set AGENT_CONFIG_DIR env var (format: /bucket-name/path)."
    );
  }

  const parts = configDir.startsWith("/") ? configDir.slice(1).split("/") : configDir.split("/");
  if (parts.length < 1 || !parts[0]) {
    throw new Error("Invalid AGENT_CONFIG_DIR format. Expected: /bucket-name or /bucket-name/path");
  }

  const bucketName = parts[0];
  const objectPath = parts.slice(1).join("/");
  
  return { bucketName, objectPath };
}

export async function getAgentConfigFromReplitStorage(filename: string = "agent-config.json"): Promise<string | null> {
  try {
    const { bucketName, objectPath } = getBucketAndPath();
    const fullPath = objectPath ? `${objectPath}/${filename}` : filename;
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(fullPath);
    
    const [exists] = await file.exists();
    if (!exists) {
      console.log(`Agent config not found: ${bucketName}/${fullPath}`);
      return null;
    }

    const [content] = await file.download();
    return content.toString("utf-8");
  } catch (error) {
    console.error("Error reading agent config from Replit storage:", error);
    return null;
  }
}

export async function saveAgentConfigToReplitStorage(
  config: string,
  filename: string = "agent-config.json"
): Promise<boolean> {
  try {
    const { bucketName, objectPath } = getBucketAndPath();
    const fullPath = objectPath ? `${objectPath}/${filename}` : filename;
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(fullPath);
    
    await file.save(Buffer.from(config, "utf-8"), {
      contentType: "application/json",
    });
    
    console.log(`✅ Agent config saved to Replit storage: ${bucketName}/${fullPath}`);
    return true;
  } catch (error) {
    console.error("Error saving agent config to Replit storage:", error);
    return false;
  }
}

export async function getSourcesCacheFromReplitStorage(
  filename: string = "sources-cache.json"
): Promise<any | null> {
  try {
    const { bucketName, objectPath } = getBucketAndPath();
    const fullPath = objectPath ? `${objectPath}/${filename}` : filename;
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(fullPath);
    
    const [exists] = await file.exists();
    if (!exists) {
      console.log("No sources cache found");
      return null;
    }

    const [content] = await file.download();
    return JSON.parse(content.toString("utf-8"));
  } catch (error) {
    console.log("Error reading sources cache:", error);
    return null;
  }
}

export async function saveSourcesCacheToReplitStorage(
  sourcesCache: any,
  filename: string = "sources-cache.json"
): Promise<boolean> {
  try {
    const { bucketName, objectPath } = getBucketAndPath();
    const fullPath = objectPath ? `${objectPath}/${filename}` : filename;
    
    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(fullPath);
    
    await file.save(Buffer.from(JSON.stringify(sourcesCache, null, 2), "utf-8"), {
      contentType: "application/json",
    });
    
    console.log(`✅ Sources cache saved to Replit storage: ${bucketName}/${fullPath}`);
    return true;
  } catch (error) {
    console.error("Error saving sources cache to Replit storage:", error);
    return false;
  }
}
