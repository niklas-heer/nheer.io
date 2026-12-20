// Shared Inky news fetching and OpenRouter comment generation (workerd & Node compatible).

/** Model used for every Inky line. Override with INKY_MODEL; ids are OpenRouter ids. */
export const DEFAULT_INKY_MODEL = "openai/gpt-5.6-luna";

export class InkyGenerationError extends Error {}

export const TOKENS_PER_LINE = 400;

export function outputBudget(lines: number): number {
  return Math.max(1500, lines * TOKENS_PER_LINE);
}

export async function requestCommentArray(
  prompt: string,
  apiKey: string,
  model: string,
  maxTokens: number,
): Promise<string[]> {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  const data: any = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    const message = data.error?.message ?? `HTTP ${response.status}`;
    throw new InkyGenerationError(`OpenRouter rejected model ${model}: ${message}`);
  }
  const choice = data.choices?.[0] ?? {};
  const content: string = choice.message?.content ?? "";
  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    const finish = choice.finish_reason ?? "unknown";
    const used = data.usage?.completion_tokens;
    const reason =
      finish === "length"
        ? `reply cut off at ${used ?? maxTokens} of ${maxTokens} completion tokens`
        : `finish_reason ${finish}, ${content.length} characters`;
    throw new InkyGenerationError(
      `No JSON array in reply from ${model} (${reason}): ${content.slice(0, 120)}`,
    );
  }
  const parsed = JSON.parse(jsonMatch[0]);
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
    throw new InkyGenerationError(`Reply from ${model} is not an array of strings`);
  }
  return parsed;
}

export interface NewsItem {
  title: string;
  url: string;
  source: "hackernews" | "thenewstack" | "devops";
}

export interface GeneratedComment {
  comment: string;
  sourceTitle: string | null;
  sourceUrl: string;
  sourceType: string;
}

export async function fetchHackerNews(count = 5): Promise<NewsItem[]> {
  try {
    const topStoriesRes = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json", {
      signal: AbortSignal.timeout(10_000),
    });
    const topStoryIds: number[] = await topStoriesRes.json();

    const stories: NewsItem[] = [];
    for (const id of topStoryIds.slice(0, count)) {
      const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
        signal: AbortSignal.timeout(10_000),
      });
      const story = (await storyRes.json()) as { title?: string; url?: string } | null;
      if (story?.title && story?.url) {
        stories.push({
          title: story.title,
          url: story.url,
          source: "hackernews",
        });
      }
    }
    return stories;
  } catch (error) {
    console.error("Failed to fetch Hacker News:", error);
    return [];
  }
}

function parseRssFeed(xml: string, source: "thenewstack" | "devops", count = 5): NewsItem[] {
  const items: NewsItem[] = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];

  for (const itemXml of itemMatches.slice(0, count)) {
    let titleMatch = itemXml.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/);
    if (!titleMatch) {
      titleMatch = itemXml.match(/<title>([^<]+)<\/title>/);
    }
    const linkMatch = itemXml.match(/<link>([^<]+)<\/link>/);
    if (titleMatch && linkMatch) {
      items.push({
        title: titleMatch[1].trim(),
        url: linkMatch[1].trim(),
        source,
      });
    }
  }
  return items;
}

export async function fetchTheNewStack(count = 5): Promise<NewsItem[]> {
  try {
    const res = await fetch("https://thenewstack.io/feed/", {
      signal: AbortSignal.timeout(10_000),
    });
    const xml = await res.text();
    return parseRssFeed(xml, "thenewstack", count);
  } catch (error) {
    console.error("Failed to fetch The New Stack:", error);
    return [];
  }
}

export async function fetchDevOpsCom(count = 5): Promise<NewsItem[]> {
  try {
    const res = await fetch("https://devops.com/feed/", {
      signal: AbortSignal.timeout(10_000),
    });
    const xml = await res.text();
    return parseRssFeed(xml, "devops", count);
  } catch (error) {
    console.error("Failed to fetch DevOps.com:", error);
    return [];
  }
}

export const INKY_PERSONA = `You are Inky, a small purple octopus who lives at the bottom of a developer’s website. You are on call. You have a tank, eight arms, a very ordinary office job and far too much confidence in your own work.

Speak in the first person, conversational and dry. You are trying to sound professional while a small, specific disaster unfolds. You are often the cause. Let the reader figure that out a beat before you do.
Start with a recognizable detail. Find one absurd but believable consequence. Put the funniest detail last and stop there. A reader should understand the joke without opening a link.
Vary the setup. Try a tiny confession, a literal reading of office jargon, overheard dialogue, or an incident report that gives away more than you intended. Skip canned openings, numbered incidents, achievements, generic sarcasm, sea puns and emoji.
Example of the timing only, never reuse it: “I asked for a raise. They put my tank on two books.”
Make fun of tools, systems, developer habits or yourself. Never mock or name individual people. When the subject is serious, aim the joke at your own office life.
One or two short sentences, at most 150 characters per line.`;

export function newsPrompt(news: NewsItem[]): string {
  const newsList = news.map((n, i) => `${i + 1}. "${n.title}"`).join("\n");
  return `${INKY_PERSONA}

Write one line per headline, in order. Each line is about its own headline; do not invent facts beyond what the headline says.

${newsList}

Respond with ONLY a JSON array of strings, one per headline:
["line 1", "line 2", ...]`;
}

export async function generateNewsComments(
  news: NewsItem[],
  apiKey: string,
  model = DEFAULT_INKY_MODEL,
): Promise<GeneratedComment[]> {
  if (news.length === 0) return [];
  const comments = await requestCommentArray(newsPrompt(news), apiKey, model, outputBudget(news.length));
  if (comments.length !== news.length) {
    throw new InkyGenerationError(`Asked ${model} for ${news.length} comments, received ${comments.length}`);
  }
  return comments.map((comment, i) => ({
    comment,
    sourceTitle: news[i].title,
    sourceUrl: news[i].url,
    sourceType: news[i].source,
  }));
}

export function generalPrompt(count: number): string {
  return `${INKY_PERSONA}

Write ${count} lines with no headline. Topics: programming frustrations, dependency hell, YAML, legacy code, git disasters, framework fatigue, on-call life, backups nobody tested.

Respond with ONLY a JSON array of ${count} strings:
["line 1", "line 2", ...]`;
}

export async function generateGeneralComments(
  count: number,
  apiKey: string,
  model = DEFAULT_INKY_MODEL,
): Promise<GeneratedComment[]> {
  const comments = await requestCommentArray(generalPrompt(count), apiKey, model, outputBudget(count));
  return comments.map((comment) => ({
    comment,
    sourceTitle: null,
    sourceUrl: `general-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    sourceType: "general",
  }));
}
