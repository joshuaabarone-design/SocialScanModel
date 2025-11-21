const BRS_API_URL = process.env.BRS_API_URL;
const BRS_API_KEY = process.env.BRS_API_KEY;

// Validate configuration on module load
if (BRS_API_URL && !BRS_API_KEY) {
  throw new Error('BRS_API_URL is set but BRS_API_KEY is missing. Both must be configured together.');
}
if (!BRS_API_URL && BRS_API_KEY) {
  throw new Error('BRS_API_KEY is set but BRS_API_URL is missing. Both must be configured together.');
}

export const isBRSEnabled = Boolean(BRS_API_URL && BRS_API_KEY);

export interface BRSProfile {
  targetType: string;
  targetName: string;
  results: any;
  timestamp: string;
  requestMetadata?: {
    searchId: string;
    additionalInfo?: string;
    socialConnectionUsed?: boolean;
  };
}

export interface BRSResponse {
  status?: string;
  tone_prompt?: string;
  [key: string]: any;
}

export async function sendProfileToBRS(profile: BRSProfile): Promise<BRSResponse> {
  if (!isBRSEnabled) {
    throw new Error('BRS integration is not configured. Set BRS_API_URL and BRS_API_KEY environment variables.');
  }

  const url = `${BRS_API_URL}/ingest_persona_profile`;
  
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${BRS_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(profile)
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`BRS error ${res.status}: ${errorText}`);
    }

    return await res.json();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to send profile to BRS: ${error.message}`);
    }
    throw new Error('Failed to send profile to BRS: Unknown error');
  }
}

export async function sendProfileToBRSWithRetry(
  profile: BRSProfile, 
  maxRetries: number = 3
): Promise<{ success: boolean; response?: BRSResponse; error?: string }> {
  let lastError: string = '';
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await sendProfileToBRS(profile);
      console.log(`✅ BRS acknowledged profile for ${profile.targetName}:`, {
        status: response.status,
        tone: response.tone_prompt,
        attempt
      });
      return { success: true, response };
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Unknown error';
      
      const isRetryable = lastError.includes('500') || 
                         lastError.includes('502') || 
                         lastError.includes('503') || 
                         lastError.includes('504') ||
                         lastError.includes('ECONNREFUSED') ||
                         lastError.includes('ETIMEDOUT');
      
      if (!isRetryable || attempt === maxRetries) {
        console.error(`❌ BRS integration failed for ${profile.targetName}:`, lastError);
        return { success: false, error: lastError };
      }
      
      const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
      console.warn(`⚠️ BRS attempt ${attempt}/${maxRetries} failed, retrying in ${backoffMs}ms:`, lastError);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
  
  return { success: false, error: lastError };
}
