export function extractTextFromFile(buffer: Buffer, filename: string): string {
  const text = buffer.toString('utf-8');
  return text;
}

export function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/g;
  const matches = text.match(urlRegex);
  return matches ? Array.from(new Set(matches)) : [];
}

function isPrivateIP(hostname: string): boolean {
  const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
  const match = hostname.match(ipv4Regex);
  
  if (!match) {
    return false;
  }
  
  const [, a, b, c, d] = match.map(Number);
  
  if (a === 127) return true;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  
  return false;
}

function isValidUrl(urlString: string): { valid: boolean; error?: string } {
  try {
    const url = new URL(urlString);
    
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
    }
    
    const hostname = url.hostname.toLowerCase();
    
    if (hostname === 'localhost' || hostname === '0.0.0.0') {
      return { valid: false, error: 'Localhost access is not allowed' };
    }
    
    if (hostname.endsWith('.local') || hostname.endsWith('.localhost')) {
      return { valid: false, error: 'Local domain access is not allowed' };
    }
    
    if (hostname.includes('metadata') || hostname === '169.254.169.254') {
      return { valid: false, error: 'Metadata service access is not allowed' };
    }
    
    if (isPrivateIP(hostname)) {
      return { valid: false, error: 'Private IP address access is not allowed' };
    }
    
    const blockedDomains = ['internal', 'corp', 'intranet'];
    if (blockedDomains.some(blocked => hostname.includes(blocked))) {
      return { valid: false, error: 'Internal domain access is not allowed' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export async function fetchUrlContent(url: string): Promise<{ url: string; content: string; error?: string }> {
  const validation = isValidUrl(url);
  if (!validation.valid) {
    console.warn(`Blocked URL fetch: ${url} - ${validation.error}`);
    return {
      url,
      content: '',
      error: `URL blocked: ${validation.error}`,
    };
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PsyProfile/1.0)',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return {
        url,
        content: '',
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    
    if (!contentType.includes('text/') && !contentType.includes('application/json')) {
      return {
        url,
        content: '',
        error: 'Non-text content type',
      };
    }

    const text = await response.text();
    const truncated = text.slice(0, 10000);
    
    console.log(`Successfully fetched URL: ${url} (${truncated.length} chars)`);
    
    return {
      url,
      content: truncated,
    };
  } catch (error) {
    return {
      url,
      content: '',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function fetchMultipleUrls(urls: string[]): Promise<Array<{ url: string; content: string; error?: string }>> {
  const maxUrls = 5;
  const urlsToFetch = urls.slice(0, maxUrls);
  
  const results = await Promise.all(
    urlsToFetch.map(url => fetchUrlContent(url))
  );
  
  return results;
}
