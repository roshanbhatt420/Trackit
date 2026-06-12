/**
 * Rule-based website categorization engine.
 * No AI — uses curated domain mappings and keyword patterns.
 */

export const CATEGORIES = {
  productivity: { label: 'Productivity', color: '#ffffff', icon: '', productive: true },
  development: { label: 'Development', color: '#d4d4d4', icon: '', productive: true },
  education: { label: 'Education', color: '#a3a3a3', icon: '', productive: true },
  communication: { label: 'Communication', color: '#737373', icon: '', productive: true },
  finance: { label: 'Finance', color: '#525252', icon: '', productive: true },
  health: { label: 'Health', color: '#404040', icon: '', productive: true },
  news: { label: 'News', color: '#262626', icon: '', productive: false },
  social_media: { label: 'Social Media', color: '#9ca3af', icon: '', productive: false },
  entertainment: { label: 'Entertainment', color: '#6b7280', icon: '', productive: false },
  shopping: { label: 'Shopping', color: '#4b5563', icon: '', productive: false },
  other: { label: 'Other', color: '#374151', icon: '', productive: false }
};

// Exact domain → category
const DOMAIN_MAP = {
  // Development
  'github.com': 'development', 'gitlab.com': 'development', 'bitbucket.org': 'development',
  'stackoverflow.com': 'development', 'stackexchange.com': 'development',
  'developer.mozilla.org': 'development', 'npmjs.com': 'development', 'pypi.org': 'development',
  'hub.docker.com': 'development', 'codepen.io': 'development', 'codesandbox.io': 'development',
  'replit.com': 'development', 'vercel.com': 'development', 'netlify.com': 'development',
  'heroku.com': 'development', 'dev.to': 'development', 'hashnode.dev': 'development',
  'news.ycombinator.com': 'development', 'leetcode.com': 'development',
  'hackerrank.com': 'development', 'codewars.com': 'development', 'exercism.org': 'development',
  'w3schools.com': 'development', 'css-tricks.com': 'development',
  'crates.io': 'development', 'pkg.go.dev': 'development', 'docs.rs': 'development',
  'aws.amazon.com': 'development', 'console.cloud.google.com': 'development',
  'portal.azure.com': 'development', 'digitalocean.com': 'development',

  // Productivity
  'docs.google.com': 'productivity', 'sheets.google.com': 'productivity',
  'slides.google.com': 'productivity', 'drive.google.com': 'productivity',
  'notion.so': 'productivity', 'notion.site': 'productivity',
  'trello.com': 'productivity', 'asana.com': 'productivity', 'monday.com': 'productivity',
  'clickup.com': 'productivity', 'airtable.com': 'productivity', 'figma.com': 'productivity',
  'canva.com': 'productivity', 'miro.com': 'productivity', 'todoist.com': 'productivity',
  'linear.app': 'productivity', 'calendar.google.com': 'productivity',
  'office.com': 'productivity', 'dropbox.com': 'productivity', 'evernote.com': 'productivity',

  // Social Media
  'facebook.com': 'social_media', 'www.facebook.com': 'social_media',
  'twitter.com': 'social_media', 'x.com': 'social_media',
  'instagram.com': 'social_media', 'www.instagram.com': 'social_media',
  'tiktok.com': 'social_media', 'www.tiktok.com': 'social_media',
  'reddit.com': 'social_media', 'www.reddit.com': 'social_media',
  'linkedin.com': 'social_media', 'www.linkedin.com': 'social_media',
  'pinterest.com': 'social_media', 'tumblr.com': 'social_media',
  'snapchat.com': 'social_media', 'threads.net': 'social_media',
  'mastodon.social': 'social_media', 'bsky.app': 'social_media',

  // Entertainment
  'youtube.com': 'entertainment', 'www.youtube.com': 'entertainment',
  'netflix.com': 'entertainment', 'www.netflix.com': 'entertainment',
  'twitch.tv': 'entertainment', 'www.twitch.tv': 'entertainment',
  'spotify.com': 'entertainment', 'open.spotify.com': 'entertainment',
  'music.youtube.com': 'entertainment', 'disneyplus.com': 'entertainment',
  'hulu.com': 'entertainment', 'max.com': 'entertainment',
  'primevideo.com': 'entertainment', 'crunchyroll.com': 'entertainment',
  'soundcloud.com': 'entertainment', 'vimeo.com': 'entertainment',
  '9gag.com': 'entertainment', 'imgur.com': 'entertainment',
  'store.steampowered.com': 'entertainment',

  // Education
  'coursera.org': 'education', 'udemy.com': 'education', 'edx.org': 'education',
  'khanacademy.org': 'education', 'pluralsight.com': 'education',
  'skillshare.com': 'education', 'brilliant.org': 'education', 'duolingo.com': 'education',
  'scholar.google.com': 'education', 'en.wikipedia.org': 'education',
  'wikipedia.org': 'education', 'britannica.com': 'education',
  'academia.edu': 'education', 'researchgate.net': 'education',
  'frontendmasters.com': 'education', 'egghead.io': 'education',
  'freecodecamp.org': 'education',

  // Shopping
  'amazon.com': 'shopping', 'www.amazon.com': 'shopping',
  'ebay.com': 'shopping', 'walmart.com': 'shopping', 'target.com': 'shopping',
  'bestbuy.com': 'shopping', 'etsy.com': 'shopping', 'aliexpress.com': 'shopping',
  'shopify.com': 'shopping', 'wayfair.com': 'shopping', 'newegg.com': 'shopping',
  'shein.com': 'shopping',

  // News
  'cnn.com': 'news', 'bbc.com': 'news', 'bbc.co.uk': 'news',
  'nytimes.com': 'news', 'theguardian.com': 'news', 'reuters.com': 'news',
  'apnews.com': 'news', 'washingtonpost.com': 'news', 'bloomberg.com': 'news',
  'cnbc.com': 'news', 'techcrunch.com': 'news', 'theverge.com': 'news',
  'wired.com': 'news', 'arstechnica.com': 'news',

  // Communication
  'mail.google.com': 'communication', 'outlook.live.com': 'communication',
  'outlook.office.com': 'communication', 'mail.yahoo.com': 'communication',
  'mail.proton.me': 'communication', 'slack.com': 'communication',
  'app.slack.com': 'communication', 'discord.com': 'communication',
  'teams.microsoft.com': 'communication', 'zoom.us': 'communication',
  'meet.google.com': 'communication', 'web.whatsapp.com': 'communication',
  'web.telegram.org': 'communication', 'messenger.com': 'communication',

  // Finance
  'robinhood.com': 'finance', 'coinbase.com': 'finance',
  'binance.com': 'finance', 'paypal.com': 'finance', 'venmo.com': 'finance',
  'mint.com': 'finance', 'chase.com': 'finance', 'wellsfargo.com': 'finance',

  // Health
  'webmd.com': 'health', 'mayoclinic.org': 'health', 'healthline.com': 'health',
  'myfitnesspal.com': 'health', 'strava.com': 'health', 'fitbit.com': 'health',
};

// Keyword patterns for fallback matching
const KEYWORD_PATTERNS = [
  { keywords: ['github', 'gitlab', 'code', 'dev', 'stack', 'npm', 'docker'], category: 'development' },
  { keywords: ['docs', 'drive', 'notion', 'trello', 'asana', 'project'], category: 'productivity' },
  { keywords: ['shop', 'store', 'buy', 'deal', 'cart', 'market'], category: 'shopping' },
  { keywords: ['news', 'press', 'journal', 'times', 'post', 'herald'], category: 'news' },
  { keywords: ['learn', 'course', 'edu', 'academy', 'university', 'school', 'tutorial'], category: 'education' },
  { keywords: ['mail', 'email', 'chat', 'message', 'slack', 'teams'], category: 'communication' },
  { keywords: ['video', 'stream', 'music', 'game', 'play', 'watch', 'movie'], category: 'entertainment' },
  { keywords: ['social', 'friend', 'follow', 'tweet', 'post', 'feed'], category: 'social_media' },
  { keywords: ['bank', 'finance', 'invest', 'trade', 'crypto', 'money'], category: 'finance' },
  { keywords: ['health', 'medical', 'fitness', 'wellness', 'doctor', 'clinic'], category: 'health' },
];

/**
 * Categorize a URL/domain.
 * Priority: user overrides > exact domain > subdomain parent > keyword patterns > 'other'
 */
export function categorize(hostname, userOverrides = {}) {
  if (!hostname) return 'other';
  const domain = hostname.replace(/^www\./, '');

  // 1. User overrides
  if (userOverrides[domain]) return userOverrides[domain];
  if (userOverrides[hostname]) return userOverrides[hostname];

  // 2. Exact domain match
  if (DOMAIN_MAP[hostname]) return DOMAIN_MAP[hostname];
  if (DOMAIN_MAP[domain]) return DOMAIN_MAP[domain];

  // 3. Check parent domain (e.g., subdomain.github.com → github.com)
  const parts = domain.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    if (DOMAIN_MAP[parent]) return DOMAIN_MAP[parent];
  }

  // 4. Keyword matching
  const domainLower = domain.toLowerCase();
  for (const { keywords, category } of KEYWORD_PATTERNS) {
    if (keywords.some(kw => domainLower.includes(kw))) return category;
  }

  return 'other';
}

/**
 * Check if a category is productive.
 */
export function isProductive(category) {
  return CATEGORIES[category]?.productive ?? false;
}
