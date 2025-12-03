import { JSDOM } from 'jsdom';

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  content?: string;
}

export interface ScrapedData {
  sources: WebSearchResult[];
  combinedContent: string;
  searchQuery: string;
}

export async function searchAndScrapeTarget(
  targetName: string,
  targetType: 'person' | 'entity',
  additionalContext?: string
): Promise<ScrapedData> {
  const searchQueries = generateSearchQueries(targetName, targetType, additionalContext);
  const allResults: WebSearchResult[] = [];
  
  console.log(`🔍 Starting web search for: ${targetName}`);
  
  for (const query of searchQueries.slice(0, 3)) { // Limit to 3 queries
    try {
      const results = await performWebSearch(query);
      allResults.push(...results);
    } catch (error) {
      console.error(`Search failed for query "${query}":`, error);
    }
  }

  // Deduplicate by URL
  const uniqueResults = deduplicateResults(allResults);
  
  // Fetch content from top results
  const enrichedResults = await enrichResultsWithContent(uniqueResults.slice(0, 5));
  
  // Combine all content for analysis
  const combinedContent = enrichedResults
    .map(r => `Source: ${r.title}\nURL: ${r.url}\n${r.content || r.snippet}`)
    .join('\n\n---\n\n');

  console.log(`✅ Web scraping complete: ${enrichedResults.length} sources found`);
  
  return {
    sources: enrichedResults,
    combinedContent,
    searchQuery: searchQueries[0]
  };
}

function generateSearchQueries(
  targetName: string,
  targetType: 'person' | 'entity',
  additionalContext?: string
): string[] {
  const queries: string[] = [];
  
  if (targetType === 'person') {
    queries.push(`${targetName} biography background`);
    queries.push(`${targetName} career professional history`);
    queries.push(`${targetName} personality interviews`);
    if (additionalContext) {
      queries.push(`${targetName} ${additionalContext}`);
    }
  } else {
    queries.push(`${targetName} company overview`);
    queries.push(`${targetName} history founding story`);
    queries.push(`${targetName} culture values leadership`);
    if (additionalContext) {
      queries.push(`${targetName} ${additionalContext}`);
    }
  }
  
  return queries;
}

async function performWebSearch(query: string): Promise<WebSearchResult[]> {
  try {
    // Use DuckDuckGo HTML search (no API key required)
    const encodedQuery = encodeURIComponent(query);
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodedQuery}`;
    
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      }
    });

    if (!response.ok) {
      console.error(`Search request failed: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    const results: WebSearchResult[] = [];
    const resultElements = document.querySelectorAll('.result');
    
    resultElements.forEach((el) => {
      const titleEl = el.querySelector('.result__title a');
      const snippetEl = el.querySelector('.result__snippet');
      const urlEl = el.querySelector('.result__url');
      
      if (titleEl && snippetEl) {
        const href = titleEl.getAttribute('href') || '';
        // DuckDuckGo uses redirect URLs, extract actual URL
        const urlMatch = href.match(/uddg=([^&]+)/);
        const actualUrl = urlMatch ? decodeURIComponent(urlMatch[1]) : href;
        
        results.push({
          title: titleEl.textContent?.trim() || '',
          url: actualUrl || urlEl?.textContent?.trim() || '',
          snippet: snippetEl.textContent?.trim() || ''
        });
      }
    });

    return results.slice(0, 5); // Top 5 results per query
  } catch (error) {
    console.error('Web search error:', error);
    return [];
  }
}

function deduplicateResults(results: WebSearchResult[]): WebSearchResult[] {
  const seen = new Set<string>();
  return results.filter(r => {
    const key = r.url.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function enrichResultsWithContent(results: WebSearchResult[]): Promise<WebSearchResult[]> {
  const enriched: WebSearchResult[] = [];
  
  for (const result of results) {
    try {
      // Skip non-http URLs and problematic domains
      if (!result.url.startsWith('http')) {
        enriched.push(result);
        continue;
      }

      // Skip social media and video sites (they block scraping)
      const skipDomains = ['facebook.com', 'twitter.com', 'x.com', 'instagram.com', 
                          'linkedin.com', 'youtube.com', 'tiktok.com'];
      if (skipDomains.some(d => result.url.includes(d))) {
        enriched.push(result);
        continue;
      }

      const content = await fetchPageContent(result.url);
      enriched.push({
        ...result,
        content: content || result.snippet
      });
    } catch (error) {
      // If fetch fails, just use the snippet
      enriched.push(result);
    }
  }
  
  return enriched;
}

async function fetchPageContent(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      }
    });
    
    clearTimeout(timeout);

    if (!response.ok) return null;
    
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return null;

    const html = await response.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    // Remove scripts, styles, nav, footer, ads
    const removeSelectors = ['script', 'style', 'nav', 'footer', 'header', 
                            '.ad', '.advertisement', '.sidebar', '.menu',
                            '[role="navigation"]', '[role="banner"]'];
    removeSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.remove());
    });
    
    // Extract main content
    const mainContent = document.querySelector('main, article, .content, .post, #content, #main') 
                      || document.body;
    
    // Get text content and clean it
    let text = mainContent?.textContent || '';
    text = text
      .replace(/\s+/g, ' ')           // Normalize whitespace
      .replace(/\n\s*\n/g, '\n')      // Remove extra line breaks
      .trim();
    
    // Limit content length to avoid token limits
    if (text.length > 3000) {
      text = text.substring(0, 3000) + '...';
    }
    
    return text.length > 100 ? text : null;
  } catch (error) {
    return null;
  }
}

export function formatWebSourcesForAgent(scrapedData: ScrapedData): string {
  if (!scrapedData.sources.length) {
    return '';
  }
  
  let output = '\n\n=== WEB RESEARCH DATA ===\n';
  output += `Search performed for: ${scrapedData.searchQuery}\n\n`;
  
  scrapedData.sources.forEach((source, i) => {
    output += `--- Source ${i + 1}: ${source.title} ---\n`;
    output += `URL: ${source.url}\n`;
    output += `${source.content || source.snippet}\n\n`;
  });
  
  return output;
}
