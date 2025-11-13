export function extractTextFromFile(buffer: Buffer, filename: string): string {
  const text = buffer.toString('utf-8');
  return text;
}

export function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/g;
  const matches = text.match(urlRegex);
  return matches ? Array.from(new Set(matches)) : [];
}

export async function fetchUrlContent(url: string): Promise<{ url: string; content: string; error?: string }> {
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
