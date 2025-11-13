import { JSDOM } from 'jsdom';

interface FetchedSource {
  url: string;
  text: string;
  error?: string;
}

export interface SourcesCache {
  [url: string]: string;
}

function isValidUrl(urlString: string): { valid: boolean; error?: string } {
  try {
    const url = new URL(urlString);
    
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { valid: false, error: 'Only HTTP and HTTPS protocols allowed' };
    }
    
    const hostname = url.hostname.toLowerCase();
    
    // Block localhost and private IPs (basic validation)
    if (hostname === 'localhost' || hostname === '0.0.0.0' || hostname === '127.0.0.1') {
      return { valid: false, error: 'Localhost access not allowed' };
    }
    
    // Block common internal domains
    if (hostname.endsWith('.local') || hostname.endsWith('.localhost')) {
      return { valid: false, error: 'Internal domain access not allowed' };
    }
    
    // Block metadata service
    if (hostname.includes('metadata') || hostname === '169.254.169.254') {
      return { valid: false, error: 'Metadata service access not allowed' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export async function fetchSourceUrl(url: string, maxChars: number = 8000): Promise<FetchedSource> {
  const validation = isValidUrl(url);
  if (!validation.valid) {
    console.warn(`Blocked URL: ${url} - ${validation.error}`);
    return {
      url,
      text: '',
      error: `Blocked: ${validation.error}`,
    };
  }

  try {
    console.log(`Fetching source URL: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PsyProfile/1.0)',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return {
        url,
        text: '',
        error: `HTTP ${response.status}`,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
      return {
        url,
        text: '',
        error: 'Non-text content',
      };
    }

    const html = await response.text();
    
    // Extract visible text from HTML
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    // Remove script and style elements
    const scripts = document.querySelectorAll('script, style');
    scripts.forEach((el: Element) => el.remove());
    
    const text = document.body.textContent || '';
    
    // Clean up whitespace
    const cleaned = text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
    
    const truncated = cleaned.slice(0, maxChars);
    
    console.log(`Fetched ${truncated.length} chars from ${url}`);
    
    return {
      url,
      text: truncated,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Failed to fetch ${url}:`, errorMsg);
    return {
      url,
      text: '',
      error: errorMsg,
    };
  }
}

export async function fetchMultipleSources(urls: string[], maxUrls: number = 10): Promise<SourcesCache> {
  const urlsToFetch = urls.slice(0, maxUrls);
  console.log(`Fetching ${urlsToFetch.length} source URLs...`);
  
  const results = await Promise.all(
    urlsToFetch.map(url => fetchSourceUrl(url))
  );
  
  const cache: SourcesCache = {};
  
  for (const result of results) {
    if (result.text) {
      cache[result.url] = result.text;
    } else if (result.error) {
      cache[result.url] = `[Error: ${result.error}]`;
    }
  }
  
  console.log(`Successfully fetched ${Object.keys(cache).length} sources`);
  
  return cache;
}
