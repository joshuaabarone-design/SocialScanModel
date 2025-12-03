import { JSDOM } from 'jsdom';

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  content?: string;
  category?: string; // biography, career, personality, news, quotes, social
}

export interface ScrapedData {
  sources: WebSearchResult[];
  combinedContent: string;
  searchQuery: string;
  wikipedia?: string;
  quotes?: string[];
  news?: string[];
  socialProfiles?: string[];
}

// Categories of information to gather
const PERSON_SEARCH_CATEGORIES = [
  { category: 'biography', queries: ['biography background early life', 'who is personal history'] },
  { category: 'career', queries: ['career professional history achievements', 'work experience accomplishments'] },
  { category: 'personality', queries: ['personality interviews behavior style', 'character traits temperament'] },
  { category: 'quotes', queries: ['quotes famous sayings statements', 'interview quotes what said about'] },
  { category: 'news', queries: ['latest news recent developments', 'news headlines controversy'] },
  { category: 'opinions', queries: ['views beliefs opinions stance on', 'philosophy worldview values'] },
  { category: 'leadership', queries: ['leadership style management approach', 'how leads decision making'] },
  { category: 'relationships', queries: ['relationships family friends network', 'collaborations partnerships'] },
];

const ENTITY_SEARCH_CATEGORIES = [
  { category: 'overview', queries: ['company overview about history', 'what is founded when'] },
  { category: 'culture', queries: ['company culture values mission', 'workplace environment employee reviews'] },
  { category: 'leadership', queries: ['leadership team executives CEO', 'founders management board'] },
  { category: 'news', queries: ['latest news headlines developments', 'recent announcements press releases'] },
  { category: 'reputation', queries: ['reputation reviews ratings', 'customer feedback complaints praise'] },
  { category: 'strategy', queries: ['business strategy model approach', 'competitive advantage products services'] },
  { category: 'controversy', queries: ['controversy scandals issues problems', 'criticism lawsuits challenges'] },
  { category: 'achievements', queries: ['achievements awards recognition', 'milestones accomplishments success'] },
];

export async function searchAndScrapeTarget(
  targetName: string,
  targetType: 'person' | 'entity',
  additionalContext?: string
): Promise<ScrapedData> {
  const categories = targetType === 'person' ? PERSON_SEARCH_CATEGORIES : ENTITY_SEARCH_CATEGORIES;
  const allResults: WebSearchResult[] = [];
  
  console.log(`🔍 Starting comprehensive web research for: ${targetName}`);
  console.log(`📊 Searching across ${categories.length} categories...`);
  
  // Search each category
  for (const cat of categories) {
    for (const queryTemplate of cat.queries.slice(0, 1)) { // Use first query per category
      const query = `${targetName} ${queryTemplate}`;
      try {
        const results = await performWebSearch(query);
        results.forEach(r => r.category = cat.category);
        allResults.push(...results);
        // Small delay to be respectful to search engines
        await delay(300);
      } catch (error) {
        console.error(`Search failed for "${cat.category}":`, error);
      }
    }
  }

  // Add context-specific search if provided
  if (additionalContext) {
    try {
      const contextResults = await performWebSearch(`${targetName} ${additionalContext}`);
      contextResults.forEach(r => r.category = 'context');
      allResults.push(...contextResults);
    } catch (error) {
      console.error('Context search failed:', error);
    }
  }

  // Try to get Wikipedia article specifically
  let wikipedia: string | undefined;
  try {
    wikipedia = await fetchWikipediaContent(targetName);
    if (wikipedia) {
      console.log(`📚 Wikipedia article found for ${targetName}`);
    }
  } catch (error) {
    console.error('Wikipedia fetch failed:', error);
  }

  // Deduplicate by URL
  const uniqueResults = deduplicateResults(allResults);
  console.log(`📄 Found ${uniqueResults.length} unique sources`);
  
  // Fetch content from top results per category (more thorough)
  const enrichedResults = await enrichResultsWithContent(uniqueResults.slice(0, 12));
  
  // Extract quotes from content
  const quotes = extractQuotes(enrichedResults, targetName);
  
  // Extract news headlines
  const news = extractNewsHeadlines(enrichedResults);
  
  // Combine all content for analysis with better organization
  const combinedContent = formatCombinedContent(enrichedResults, wikipedia);

  console.log(`✅ Web research complete: ${enrichedResults.length} sources enriched`);
  if (wikipedia) console.log(`📚 Includes Wikipedia content`);
  if (quotes.length > 0) console.log(`💬 Found ${quotes.length} quotes`);
  
  return {
    sources: enrichedResults,
    combinedContent,
    searchQuery: `${targetName} comprehensive research`,
    wikipedia,
    quotes: quotes.length > 0 ? quotes : undefined,
    news: news.length > 0 ? news : undefined
  };
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function performWebSearch(query: string): Promise<WebSearchResult[]> {
  try {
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
        const urlMatch = href.match(/uddg=([^&]+)/);
        const actualUrl = urlMatch ? decodeURIComponent(urlMatch[1]) : href;
        
        results.push({
          title: titleEl.textContent?.trim() || '',
          url: actualUrl || urlEl?.textContent?.trim() || '',
          snippet: snippetEl.textContent?.trim() || ''
        });
      }
    });

    return results.slice(0, 8); // Top 8 results per query
  } catch (error) {
    console.error('Web search error:', error);
    return [];
  }
}

async function fetchWikipediaContent(targetName: string): Promise<string | undefined> {
  try {
    // Use Wikipedia API to get article summary
    const encodedName = encodeURIComponent(targetName);
    const apiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodedName}`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'PsyProfile/1.0 (Psychological Analysis Tool)',
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      // Try with underscores instead of spaces
      const altName = targetName.replace(/\s+/g, '_');
      const altResponse = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(altName)}`,
        { headers: { 'User-Agent': 'PsyProfile/1.0', 'Accept': 'application/json' } }
      );
      if (!altResponse.ok) return undefined;
      const altData = await altResponse.json();
      return altData.extract;
    }
    
    const data = await response.json();
    
    // Also try to get more detailed content from the full article
    let fullContent = data.extract || '';
    
    try {
      const fullUrl = `https://en.wikipedia.org/api/rest_v1/page/html/${encodedName}`;
      const fullResponse = await fetch(fullUrl, {
        headers: { 'User-Agent': 'PsyProfile/1.0' }
      });
      
      if (fullResponse.ok) {
        const fullHtml = await fullResponse.text();
        const dom = new JSDOM(fullHtml);
        const doc = dom.window.document;
        
        // Extract section content
        const sections = doc.querySelectorAll('section');
        const sectionTexts: string[] = [];
        
        sections.forEach((section, i) => {
          if (i < 8) { // First 8 sections
            const heading = section.querySelector('h2, h3');
            const paragraphs = section.querySelectorAll('p');
            
            if (heading && paragraphs.length > 0) {
              let sectionText = `\n### ${heading.textContent?.trim()}\n`;
              paragraphs.forEach(p => {
                const text = p.textContent?.trim();
                if (text && text.length > 50) {
                  sectionText += text + '\n';
                }
              });
              if (sectionText.length > 100) {
                sectionTexts.push(sectionText);
              }
            }
          }
        });
        
        if (sectionTexts.length > 0) {
          fullContent = data.extract + '\n' + sectionTexts.join('\n');
        }
      }
    } catch (e) {
      // Fall back to summary only
    }
    
    // Limit length
    if (fullContent.length > 8000) {
      fullContent = fullContent.substring(0, 8000) + '...';
    }
    
    return fullContent;
  } catch (error) {
    console.error('Wikipedia fetch error:', error);
    return undefined;
  }
}

function deduplicateResults(results: WebSearchResult[]): WebSearchResult[] {
  const seen = new Set<string>();
  return results.filter(r => {
    // Normalize URL for comparison
    const key = r.url.toLowerCase().replace(/\/$/, '').replace(/^https?:\/\/(www\.)?/, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function enrichResultsWithContent(results: WebSearchResult[]): Promise<WebSearchResult[]> {
  const enriched: WebSearchResult[] = [];
  
  // Process in parallel batches of 3 for speed
  const batchSize = 3;
  for (let i = 0; i < results.length; i += batchSize) {
    const batch = results.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (result) => {
        try {
          if (!result.url.startsWith('http')) {
            return result;
          }

          // Skip social media and video sites
          const skipDomains = ['facebook.com', 'twitter.com', 'x.com', 'instagram.com', 
                              'linkedin.com', 'youtube.com', 'tiktok.com', 'pinterest.com',
                              'reddit.com', 'quora.com'];
          if (skipDomains.some(d => result.url.includes(d))) {
            return result;
          }

          const content = await fetchPageContent(result.url);
          return {
            ...result,
            content: content || result.snippet
          };
        } catch (error) {
          return result;
        }
      })
    );
    enriched.push(...batchResults);
  }
  
  return enriched;
}

async function fetchPageContent(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8 second timeout
    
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
    
    // Remove noise elements
    const removeSelectors = [
      'script', 'style', 'nav', 'footer', 'header', 'aside',
      '.ad', '.advertisement', '.sidebar', '.menu', '.navigation',
      '.cookie', '.popup', '.modal', '.banner', '.social-share',
      '[role="navigation"]', '[role="banner"]', '[role="complementary"]',
      '.comments', '#comments', '.related-posts', '.recommendations'
    ];
    removeSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.remove());
    });
    
    // Try multiple content selectors
    const contentSelectors = [
      'article', 'main', '.article-content', '.post-content', 
      '.entry-content', '.content', '#content', '#main-content',
      '.story-body', '.article-body', '[itemprop="articleBody"]'
    ];
    
    let mainContent: Element | null = null;
    for (const selector of contentSelectors) {
      mainContent = document.querySelector(selector);
      if (mainContent && mainContent.textContent && mainContent.textContent.length > 200) {
        break;
      }
    }
    
    if (!mainContent) {
      mainContent = document.body;
    }
    
    // Extract text with paragraph structure preserved
    const paragraphs = mainContent.querySelectorAll('p, h1, h2, h3, h4, li');
    const textParts: string[] = [];
    
    paragraphs.forEach(el => {
      const text = el.textContent?.trim();
      if (text && text.length > 30) {
        // Add heading markers
        if (el.tagName.match(/^H[1-4]$/)) {
          textParts.push(`\n## ${text}\n`);
        } else {
          textParts.push(text);
        }
      }
    });
    
    let text = textParts.join('\n\n');
    
    // Clean up
    text = text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      .trim();
    
    // Increase content limit for more detail
    if (text.length > 5000) {
      text = text.substring(0, 5000) + '...';
    }
    
    return text.length > 150 ? text : null;
  } catch (error) {
    return null;
  }
}

function extractQuotes(results: WebSearchResult[], targetName: string): string[] {
  const quotes: string[] = [];
  const quotePatterns = [
    /[""]([^""]{20,200})[""]/g,  // Quoted text
    new RegExp(`${targetName.split(' ')[0]}\\s+said[,:]?\\s*[""]?([^.!?]{20,200})[.!?][""]?`, 'gi'),
    new RegExp(`[""]([^""]{20,200})[""]\\s*[-–—]\\s*${targetName}`, 'gi'),
  ];
  
  const seenQuotes = new Set<string>();
  
  results.forEach(result => {
    const content = result.content || result.snippet;
    quotePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const quote = match[1]?.trim();
        if (quote && !seenQuotes.has(quote.toLowerCase()) && quote.length > 20) {
          seenQuotes.add(quote.toLowerCase());
          quotes.push(quote);
        }
      }
    });
  });
  
  return quotes.slice(0, 10); // Top 10 quotes
}

function extractNewsHeadlines(results: WebSearchResult[]): string[] {
  const newsResults = results.filter(r => 
    r.category === 'news' || 
    r.url.includes('news') ||
    r.url.includes('article')
  );
  
  return newsResults.slice(0, 5).map(r => r.title);
}

function formatCombinedContent(results: WebSearchResult[], wikipedia?: string): string {
  const sections: string[] = [];
  
  // Add Wikipedia first as authoritative source
  if (wikipedia) {
    sections.push('=== WIKIPEDIA BIOGRAPHY ===\n' + wikipedia);
  }
  
  // Group results by category
  const byCategory: Record<string, WebSearchResult[]> = {};
  results.forEach(r => {
    const cat = r.category || 'general';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(r);
  });
  
  // Format each category
  const categoryLabels: Record<string, string> = {
    biography: 'BACKGROUND & BIOGRAPHY',
    career: 'CAREER & PROFESSIONAL HISTORY',
    personality: 'PERSONALITY & BEHAVIOR',
    quotes: 'QUOTES & STATEMENTS',
    news: 'RECENT NEWS & DEVELOPMENTS',
    opinions: 'VIEWS & OPINIONS',
    leadership: 'LEADERSHIP STYLE',
    relationships: 'RELATIONSHIPS & NETWORK',
    overview: 'COMPANY OVERVIEW',
    culture: 'CULTURE & VALUES',
    reputation: 'REPUTATION & REVIEWS',
    strategy: 'BUSINESS STRATEGY',
    controversy: 'CONTROVERSIES & CHALLENGES',
    achievements: 'ACHIEVEMENTS & RECOGNITION',
    context: 'CONTEXT-SPECIFIC INFORMATION',
    general: 'ADDITIONAL INFORMATION'
  };
  
  Object.entries(byCategory).forEach(([cat, catResults]) => {
    const label = categoryLabels[cat] || cat.toUpperCase();
    let section = `\n=== ${label} ===\n`;
    
    catResults.forEach((r, i) => {
      section += `\n--- Source ${i + 1}: ${r.title} ---\n`;
      section += `URL: ${r.url}\n`;
      section += `${r.content || r.snippet}\n`;
    });
    
    sections.push(section);
  });
  
  return sections.join('\n\n');
}

export function formatWebSourcesForAgent(scrapedData: ScrapedData): string {
  if (!scrapedData.sources.length && !scrapedData.wikipedia) {
    return '';
  }
  
  let output = '\n\n========== WEB RESEARCH DATA ==========\n';
  output += `Comprehensive web research completed with ${scrapedData.sources.length} sources.\n`;
  
  // Add the combined content (already organized by category)
  output += scrapedData.combinedContent;
  
  // Add extracted quotes if any
  if (scrapedData.quotes && scrapedData.quotes.length > 0) {
    output += '\n\n=== NOTABLE QUOTES ===\n';
    scrapedData.quotes.forEach((quote, i) => {
      output += `${i + 1}. "${quote}"\n`;
    });
  }
  
  // Add news headlines if any
  if (scrapedData.news && scrapedData.news.length > 0) {
    output += '\n\n=== RECENT HEADLINES ===\n';
    scrapedData.news.forEach((headline, i) => {
      output += `${i + 1}. ${headline}\n`;
    });
  }
  
  output += '\n========================================\n';
  
  return output;
}
