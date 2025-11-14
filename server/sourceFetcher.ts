import { JSDOM } from 'jsdom';
import { promises as dns } from 'dns';

interface FetchedSource {
  url: string;
  text: string;
  error?: string;
}

export interface SourcesCache {
  [url: string]: string;
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(p => isNaN(p) || p < 0 || p > 255)) {
    return false;
  }
  
  // 10.0.0.0/8
  if (parts[0] === 10) return true;
  
  // 172.16.0.0/12
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  
  // 192.168.0.0/16
  if (parts[0] === 192 && parts[1] === 168) return true;
  
  // 127.0.0.0/8 (loopback)
  if (parts[0] === 127) return true;
  
  // 169.254.0.0/16 (link-local)
  if (parts[0] === 169 && parts[1] === 254) return true;
  
  // 0.0.0.0/8
  if (parts[0] === 0) return true;
  
  // 100.64.0.0/10 (carrier-grade NAT)
  if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  
  // 192.0.0.0/24 (IETF Protocol Assignments)
  if (parts[0] === 192 && parts[1] === 0 && parts[2] === 0) return true;
  
  // 192.0.2.0/24 (TEST-NET-1)
  if (parts[0] === 192 && parts[1] === 0 && parts[2] === 2) return true;
  
  // 198.18.0.0/15 (benchmarking)
  if (parts[0] === 198 && (parts[1] === 18 || parts[1] === 19)) return true;
  
  // 198.51.100.0/24 (TEST-NET-2)
  if (parts[0] === 198 && parts[1] === 51 && parts[2] === 100) return true;
  
  // 203.0.113.0/24 (TEST-NET-3)
  if (parts[0] === 203 && parts[1] === 0 && parts[2] === 113) return true;
  
  // 224.0.0.0/4 (multicast)
  if (parts[0] >= 224 && parts[0] <= 239) return true;
  
  // 240.0.0.0/4 (reserved)
  if (parts[0] >= 240) return true;
  
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  
  // ::1 (loopback)
  if (lower === '::1' || lower === '0:0:0:0:0:0:0:1') return true;
  
  // fe80::/10 (link-local)
  if (lower.startsWith('fe80:')) return true;
  
  // fc00::/7 (unique local)
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  
  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (lower.includes('::ffff:')) return true;
  
  return false;
}

async function isValidUrl(urlString: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const url = new URL(urlString);
    
    // Only allow HTTP/HTTPS
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { valid: false, error: 'Only HTTP and HTTPS protocols allowed' };
    }
    
    const hostname = url.hostname.toLowerCase();
    
    // Block localhost variants
    if (hostname === 'localhost' || hostname === '0.0.0.0') {
      return { valid: false, error: 'Localhost access not allowed' };
    }
    
    // Block .local and .localhost domains
    if (hostname.endsWith('.local') || hostname.endsWith('.localhost')) {
      return { valid: false, error: 'Internal domain access not allowed' };
    }
    
    // Block internal domains
    if (hostname.endsWith('.internal') || hostname.endsWith('.corp')) {
      return { valid: false, error: 'Internal domain access not allowed' };
    }
    
    // Check if hostname is an IPv4 address (dotted quad)
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (ipv4Regex.test(hostname)) {
      if (isPrivateIPv4(hostname)) {
        return { valid: false, error: 'Private IP address not allowed' };
      }
    }
    
    // Check if hostname is an IPv6 address
    if (hostname.includes(':')) {
      if (isPrivateIPv6(hostname)) {
        return { valid: false, error: 'Private IP address not allowed' };
      }
    }
    
    // Block common metadata service hostnames
    if (hostname.includes('metadata')) {
      return { valid: false, error: 'Metadata service access not allowed' };
    }
    
    // Resolve hostname to IP addresses and check if any resolve to private ranges
    try {
      const addresses = await dns.resolve(hostname);
      
      for (const addr of addresses) {
        // Check IPv4 addresses
        if (addr.includes('.')) {
          if (isPrivateIPv4(addr)) {
            return { valid: false, error: 'Hostname resolves to private IP address' };
          }
        }
        // Check IPv6 addresses
        if (addr.includes(':')) {
          if (isPrivateIPv6(addr)) {
            return { valid: false, error: 'Hostname resolves to private IP address' };
          }
        }
      }
    } catch (dnsError) {
      // If DNS resolution fails, block the URL to be safe
      return { valid: false, error: 'DNS resolution failed or hostname unreachable' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

export async function fetchSourceUrl(url: string, maxChars: number = 8000): Promise<FetchedSource> {
  const validation = await isValidUrl(url);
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
