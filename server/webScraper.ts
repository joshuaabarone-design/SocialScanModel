import { JSDOM } from 'jsdom';

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  content?: string;
  category?: string;
}

export interface ScrapedData {
  sources: WebSearchResult[];
  combinedContent: string;
  searchQuery: string;
  wikipedia?: string;
  quotes?: string[];
  news?: string[];
}

// Categories of information to gather
const PERSON_SEARCH_CATEGORIES = [
  { category: 'biography', query: 'biography background' },
  { category: 'career', query: 'career achievements work' },
  { category: 'personality', query: 'personality leadership style behavior' },
  { category: 'quotes', query: 'quotes famous sayings statements' },
  { category: 'news', query: 'news latest recent' },
  { category: 'opinions', query: 'views opinions beliefs values' },
  { category: 'controversy', query: 'controversy criticism scandal' },
  { category: 'relationships', query: 'family relationships personal life' },
];

const ENTITY_SEARCH_CATEGORIES = [
  { category: 'overview', query: 'company overview about history' },
  { category: 'culture', query: 'culture values mission vision' },
  { category: 'leadership', query: 'CEO leadership executives management' },
  { category: 'news', query: 'news latest developments announcements' },
  { category: 'reputation', query: 'reputation reviews ratings' },
  { category: 'strategy', query: 'business strategy products services' },
  { category: 'controversy', query: 'controversy scandals issues problems' },
  { category: 'achievements', query: 'achievements awards recognition' },
];

// Google Custom Search API configuration
const GOOGLE_API_KEY = process.env.GOOGLE_SEARCH_API_KEY;
const GOOGLE_CSE_ID = process.env.GOOGLE_SEARCH_ENGINE_ID;

export async function searchAndScrapeTarget(
  targetName: string,
  targetType: 'person' | 'entity',
  additionalContext?: string
): Promise<ScrapedData> {
  const categories = targetType === 'person' ? PERSON_SEARCH_CATEGORIES : ENTITY_SEARCH_CATEGORIES;
  const allResults: WebSearchResult[] = [];
  
  console.log(`🔍 Starting comprehensive web research for: ${targetName}`);
  
  // Check if Google Search API is configured
  const useGoogleSearch = GOOGLE_API_KEY && GOOGLE_CSE_ID;
  if (useGoogleSearch) {
    console.log(`🔎 Using Google Custom Search API`);
  } else {
    console.log(`⚠️ Google Search API not configured - using fallback sources`);
  }
  
  // Primary source: Wikipedia (always reliable and free)
  let wikipedia: string | undefined;
  try {
    wikipedia = await fetchWikipediaContent(targetName);
    if (wikipedia) {
      console.log(`📚 Wikipedia article found for ${targetName} (${wikipedia.length} chars)`);
    }
  } catch (error) {
    console.error('Wikipedia fetch failed:', error);
  }

  // Google Search for multiple categories
  if (useGoogleSearch) {
    for (const cat of categories) {
      try {
        const searchQuery = `${targetName} ${cat.query}`;
        const results = await googleCustomSearch(searchQuery, cat.category);
        if (results.length > 0) {
          console.log(`🔎 Google found ${results.length} results for "${cat.category}"`);
          allResults.push(...results);
        }
        // Respect rate limits - Google allows 100 queries/day on free tier
        await delay(200);
      } catch (error) {
        console.error(`Google search failed for "${cat.category}":`, error);
      }
    }
  } else {
    // Fallback: DuckDuckGo Instant Answer API
    try {
      const ddgResults = await fetchDuckDuckGoInstantAnswer(targetName);
      if (ddgResults.length > 0) {
        console.log(`🦆 DuckDuckGo found ${ddgResults.length} related topics`);
        allResults.push(...ddgResults);
      }
    } catch (error) {
      console.error('DuckDuckGo API failed:', error);
    }
    
    // Fallback: Wikidata for structured facts
    try {
      const wikidataResults = await fetchWikidataInfo(targetName);
      if (wikidataResults) {
        allResults.push({
          title: `${targetName} - Wikidata Facts`,
          url: `https://www.wikidata.org/wiki/Special:Search?search=${encodeURIComponent(targetName)}`,
          snippet: wikidataResults.substring(0, 500),
          content: wikidataResults,
          category: 'facts'
        });
      }
    } catch (error) {
      // Ignore Wikidata errors
    }
  }

  // Always try Google News RSS (free)
  try {
    const newsResults = await fetchGoogleNewsRSS(targetName);
    if (newsResults.length > 0) {
      console.log(`📰 Found ${newsResults.length} news articles`);
      allResults.push(...newsResults);
    }
  } catch (error) {
    console.error('News fetch failed:', error);
  }

  // Deduplicate
  const uniqueResults = deduplicateResults(allResults);
  console.log(`📄 Found ${uniqueResults.length} unique sources`);
  
  // Enrich with page content (fetch actual page text)
  const enrichedResults = await enrichResultsWithContent(uniqueResults.slice(0, 15));
  
  // Extract quotes and news
  const quotes = extractQuotes(enrichedResults, targetName);
  const news = extractNewsHeadlines(enrichedResults);
  
  // Combine content
  const combinedContent = formatCombinedContent(enrichedResults, wikipedia);

  const totalSources = enrichedResults.length + (wikipedia ? 1 : 0);
  console.log(`✅ Web research complete: ${totalSources} total sources`);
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

async function googleCustomSearch(query: string, category: string): Promise<WebSearchResult[]> {
  if (!GOOGLE_API_KEY || !GOOGLE_CSE_ID) {
    return [];
  }
  
  try {
    const url = new URL('https://www.googleapis.com/customsearch/v1');
    url.searchParams.set('key', GOOGLE_API_KEY);
    url.searchParams.set('cx', GOOGLE_CSE_ID);
    url.searchParams.set('q', query);
    url.searchParams.set('num', '5'); // Get 5 results per category
    
    const response = await fetch(url.toString(), {
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Google API error (${response.status}):`, errorText);
      return [];
    }
    
    const data = await response.json();
    const results: WebSearchResult[] = [];
    
    if (data.items && Array.isArray(data.items)) {
      data.items.forEach((item: any) => {
        results.push({
          title: item.title || '',
          url: item.link || '',
          snippet: item.snippet || '',
          category
        });
      });
    }
    
    return results;
  } catch (error) {
    console.error('Google Custom Search error:', error);
    return [];
  }
}

async function fetchDuckDuckGoInstantAnswer(query: string): Promise<WebSearchResult[]> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'PsyProfile/1.0 (Psychological Analysis Tool)',
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) return [];
    
    const data = await response.json();
    const results: WebSearchResult[] = [];
    
    if (data.Abstract && data.AbstractText) {
      results.push({
        title: data.Heading || query,
        url: data.AbstractURL || `https://duckduckgo.com/?q=${encodeURIComponent(query)}`,
        snippet: data.AbstractText.substring(0, 500),
        content: data.AbstractText,
        category: 'overview'
      });
    }
    
    if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
      data.RelatedTopics.slice(0, 5).forEach((topic: any) => {
        if (topic.Text && topic.FirstURL) {
          results.push({
            title: topic.Text.substring(0, 100),
            url: topic.FirstURL,
            snippet: topic.Text,
            category: 'related'
          });
        }
      });
    }
    
    if (data.Infobox && data.Infobox.content) {
      const infoContent = data.Infobox.content
        .map((item: any) => `${item.label}: ${item.value}`)
        .join('\n');
      if (infoContent) {
        results.push({
          title: `${query} - Quick Facts`,
          url: data.AbstractURL || '',
          snippet: infoContent.substring(0, 500),
          content: infoContent,
          category: 'facts'
        });
      }
    }
    
    return results;
  } catch (error) {
    console.error('DuckDuckGo API error:', error);
    return [];
  }
}

async function fetchWikidataInfo(targetName: string): Promise<string | undefined> {
  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(targetName)}&language=en&format=json&origin=*`;
    const searchResponse = await fetch(searchUrl);
    if (!searchResponse.ok) return undefined;
    
    const searchData = await searchResponse.json();
    if (!searchData.search || searchData.search.length === 0) return undefined;
    
    const entityId = searchData.search[0].id;
    
    const entityUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${entityId}&languages=en&format=json&origin=*`;
    const entityResponse = await fetch(entityUrl);
    if (!entityResponse.ok) return undefined;
    
    const entityData = await entityResponse.json();
    const entity = entityData.entities?.[entityId];
    if (!entity) return undefined;
    
    const facts: string[] = [];
    
    if (entity.descriptions?.en?.value) {
      facts.push(`Description: ${entity.descriptions.en.value}`);
    }
    
    if (entity.aliases?.en) {
      const aliases = entity.aliases.en.map((a: any) => a.value).join(', ');
      if (aliases) facts.push(`Also known as: ${aliases}`);
    }
    
    return facts.length > 0 ? facts.join('\n') : undefined;
  } catch (error) {
    return undefined;
  }
}

async function fetchGoogleNewsRSS(targetName: string): Promise<WebSearchResult[]> {
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(targetName)}&hl=en-US&gl=US&ceid=US:en`;
    
    const response = await fetch(rssUrl, {
      headers: { 'User-Agent': 'PsyProfile/1.0' }
    });
    
    if (!response.ok) return [];
    
    const xml = await response.text();
    const dom = new JSDOM(xml, { contentType: 'text/xml' });
    const items = dom.window.document.querySelectorAll('item');
    
    const results: WebSearchResult[] = [];
    items.forEach((item, i) => {
      if (i < 5) {
        const title = item.querySelector('title')?.textContent || '';
        const link = item.querySelector('link')?.textContent || '';
        const description = item.querySelector('description')?.textContent || '';
        
        if (title && link) {
          results.push({
            title,
            url: link,
            snippet: description.replace(/<[^>]*>/g, '').substring(0, 300),
            category: 'news'
          });
        }
      }
    });
    
    return results;
  } catch (error) {
    return [];
  }
}

async function fetchWikipediaContent(targetName: string): Promise<string | undefined> {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(targetName)}&format=json&origin=*`;
    
    const searchResponse = await fetch(searchUrl, {
      headers: { 'User-Agent': 'PsyProfile/1.0 (Psychological Analysis Tool)' }
    });
    
    if (!searchResponse.ok) return undefined;
    
    const searchData = await searchResponse.json();
    const searchResults = searchData.query?.search || [];
    
    if (searchResults.length === 0) return undefined;
    
    const pageTitle = searchResults[0].title;
    
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
    const summaryResponse = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'PsyProfile/1.0' }
    });
    
    if (!summaryResponse.ok) return undefined;
    
    const summaryData = await summaryResponse.json();
    let fullContent = summaryData.extract || '';
    
    try {
      const parseUrl = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(pageTitle)}&prop=text&format=json&origin=*`;
      const parseResponse = await fetch(parseUrl, {
        headers: { 'User-Agent': 'PsyProfile/1.0' }
      });
      
      if (parseResponse.ok) {
        const parseData = await parseResponse.json();
        const htmlContent = parseData.parse?.text?.['*'] || '';
        
        if (htmlContent) {
          const dom = new JSDOM(htmlContent);
          const doc = dom.window.document;
          
          doc.querySelectorAll('table, .infobox, .navbox, .mw-editsection, sup, .reference, .reflist, style, script, .thumb, .mw-empty-elt').forEach(el => el.remove());
          
          const sections: string[] = [];
          const headings = doc.querySelectorAll('h2, h3');
          
          headings.forEach((heading, index) => {
            if (index < 12) {
              const headingText = heading.textContent?.replace(/\[edit\]/g, '').trim();
              const skipSections = ['See also', 'References', 'External links', 'Notes', 'Further reading', 'Bibliography', 'Sources', 'Citations'];
              
              if (headingText && !skipSections.includes(headingText)) {
                let content = `\n### ${headingText}\n`;
                
                let sibling = heading.nextElementSibling;
                let contentLength = 0;
                while (sibling && !['H2', 'H3'].includes(sibling.tagName) && contentLength < 2000) {
                  if (sibling.tagName === 'P') {
                    const text = sibling.textContent?.trim();
                    if (text && text.length > 50) {
                      content += text + '\n\n';
                      contentLength += text.length;
                    }
                  }
                  sibling = sibling.nextElementSibling;
                }
                
                if (content.length > 80) {
                  sections.push(content);
                }
              }
            }
          });
          
          if (sections.length > 0) {
            fullContent = summaryData.extract + '\n\n' + sections.join('\n');
          }
        }
      }
    } catch (e) {
      // Fall back to summary only
    }
    
    if (fullContent.length > 12000) {
      fullContent = fullContent.substring(0, 12000) + '...';
    }
    
    return fullContent.length > 100 ? fullContent : undefined;
  } catch (error) {
    console.error('Wikipedia fetch error:', error);
    return undefined;
  }
}

function deduplicateResults(results: WebSearchResult[]): WebSearchResult[] {
  const seen = new Set<string>();
  return results.filter(r => {
    const key = r.url.toLowerCase().replace(/\/$/, '').replace(/^https?:\/\/(www\.)?/, '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function enrichResultsWithContent(results: WebSearchResult[]): Promise<WebSearchResult[]> {
  const enriched: WebSearchResult[] = [];
  
  for (const result of results) {
    if (result.content && result.content.length > 200) {
      enriched.push(result);
      continue;
    }
    
    try {
      if (!result.url.startsWith('http')) {
        enriched.push(result);
        continue;
      }

      const skipDomains = ['facebook.com', 'twitter.com', 'x.com', 'instagram.com', 
                          'linkedin.com', 'youtube.com', 'tiktok.com', 'pinterest.com',
                          'reddit.com'];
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
      enriched.push(result);
    }
  }
  
  return enriched;
}

async function fetchPageContent(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    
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
    
    const removeSelectors = [
      'script', 'style', 'nav', 'footer', 'header', 'aside', 'noscript',
      '.ad', '.advertisement', '.sidebar', '.menu', '.navigation',
      '.cookie', '.popup', '.modal', '.banner', 'form', 'iframe'
    ];
    removeSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.remove());
    });
    
    const contentSelectors = [
      'article', 'main', '.article-content', '.post-content', 
      '.entry-content', '.content', '#content', '.article'
    ];
    
    let mainContent: Element | null = null;
    for (const selector of contentSelectors) {
      mainContent = document.querySelector(selector);
      if (mainContent && mainContent.textContent && mainContent.textContent.length > 300) {
        break;
      }
    }
    
    if (!mainContent) mainContent = document.body;
    
    const paragraphs = mainContent.querySelectorAll('p, h1, h2, h3, h4, li');
    const textParts: string[] = [];
    
    paragraphs.forEach(el => {
      const text = el.textContent?.trim();
      if (text && text.length > 40) {
        textParts.push(text);
      }
    });
    
    let text = textParts.join('\n\n').replace(/\s+/g, ' ').replace(/\n\s*\n\s*\n/g, '\n\n').trim();
    
    if (text.length > 5000) {
      text = text.substring(0, 5000) + '...';
    }
    
    return text.length > 200 ? text : null;
  } catch (error) {
    return null;
  }
}

function extractQuotes(results: WebSearchResult[], targetName: string): string[] {
  const quotes: string[] = [];
  const firstName = targetName.split(' ')[0];
  const quotePatterns = [
    /[""]([^""]{30,250})[""]/g,
    new RegExp(`${firstName}\\s+said[,:]?\\s*[""]?([^.!?]{30,200})[.!?][""]?`, 'gi'),
  ];
  
  const seenQuotes = new Set<string>();
  
  results.forEach(result => {
    const content = result.content || result.snippet;
    quotePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const quote = match[1]?.trim();
        if (quote && !seenQuotes.has(quote.toLowerCase()) && quote.length > 30 && quote.length < 300) {
          seenQuotes.add(quote.toLowerCase());
          quotes.push(quote);
        }
      }
    });
  });
  
  return quotes.slice(0, 8);
}

function extractNewsHeadlines(results: WebSearchResult[]): string[] {
  const newsResults = results.filter(r => r.category === 'news');
  return newsResults.slice(0, 5).map(r => r.title);
}

function formatCombinedContent(results: WebSearchResult[], wikipedia?: string): string {
  const sections: string[] = [];
  
  if (wikipedia) {
    sections.push('=== WIKIPEDIA BIOGRAPHY ===\n' + wikipedia);
  }
  
  const byCategory: Record<string, WebSearchResult[]> = {};
  results.forEach(r => {
    const cat = r.category || 'general';
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(r);
  });
  
  const categoryLabels: Record<string, string> = {
    overview: 'OVERVIEW & BACKGROUND',
    biography: 'BIOGRAPHY',
    career: 'CAREER & ACHIEVEMENTS',
    personality: 'PERSONALITY & BEHAVIOR',
    quotes: 'QUOTES & STATEMENTS',
    news: 'RECENT NEWS',
    opinions: 'VIEWS & OPINIONS',
    leadership: 'LEADERSHIP STYLE',
    relationships: 'RELATIONSHIPS & NETWORK',
    culture: 'CULTURE & VALUES',
    reputation: 'REPUTATION',
    strategy: 'BUSINESS STRATEGY',
    controversy: 'CONTROVERSIES',
    achievements: 'ACHIEVEMENTS',
    facts: 'KEY FACTS',
    related: 'RELATED INFORMATION',
    general: 'ADDITIONAL INFORMATION'
  };
  
  Object.entries(byCategory).forEach(([cat, catResults]) => {
    const label = categoryLabels[cat] || cat.toUpperCase();
    let section = `\n=== ${label} ===\n`;
    
    catResults.forEach((r, i) => {
      section += `\n--- Source ${i + 1}: ${r.title} ---\n`;
      if (r.url) section += `URL: ${r.url}\n`;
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
  const totalSources = scrapedData.sources.length + (scrapedData.wikipedia ? 1 : 0);
  output += `Research completed with ${totalSources} sources.\n`;
  
  output += scrapedData.combinedContent;
  
  if (scrapedData.quotes && scrapedData.quotes.length > 0) {
    output += '\n\n=== NOTABLE QUOTES ===\n';
    scrapedData.quotes.forEach((quote, i) => {
      output += `${i + 1}. "${quote}"\n`;
    });
  }
  
  if (scrapedData.news && scrapedData.news.length > 0) {
    output += '\n\n=== RECENT HEADLINES ===\n';
    scrapedData.news.forEach((headline, i) => {
      output += `${i + 1}. ${headline}\n`;
    });
  }
  
  output += '\n========================================\n';
  
  return output;
}
