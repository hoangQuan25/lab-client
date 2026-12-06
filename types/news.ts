export interface NewsTopic {
  key: string;
  label: string;
}

export interface NewsArticle {
  title: string;
  link: string;
  source: string;
  pubDate: string | null;
}

export interface NewsFeedResponse {
  topic: string;
  topicLabel: string;
  topics: NewsTopic[];
  articles: NewsArticle[];
  fetchedAt: string;
}
