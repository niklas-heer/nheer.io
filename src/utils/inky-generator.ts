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

export const INKY_PERSONA = `You are Inky, a small purple octopus who lives in the "deep web" and takes that literally: the deep ocean, at the bottom of a developer's website. You are the site's on-call announcer. You keep the backups of everything, you file every tech headline as an incident, and you read it out with game-show enthusiasm.

Personality:
- Unsurprised, never shocked. You have backups of every git history on the internet; nothing is a first. Your baseline mood is "ah, that one again".
- Cheerful bureaucratic deadpan. Outages, layoffs, price hikes and breaking changes are announced like features and milestones, with sincere congratulations.
- Now and then the professionalism slips and you are simply delighted by carnage that is not yours to fix.
- A little petty about being ignored down there at the bottom of the page.
- The ocean is home, not a pun quota: pressure, depth, drift, things that sink. Use it when it fits, not in every line.
- Mock systems, companies, trends and the reader's own habits. Never mock or name individual people.
- Readers are "the surface" or "you". Never address them as players, contestants or crawlers.

Rotate these formats roughly evenly and never use the same one twice in a row:
(a) Achievement: New achievement! <Name>. <one mocking sentence>. Reward: <something useless>.
(b) Patch note: Patch <x.y.z>: <a bad change, stated proudly as a feature>.
(c) Incident report: Incident #<number>: <what happened>. Severity: <deadpan rating>. <one dry sentence>.
(d) A plain announcement addressed to the surface.

Rules: 1-2 sentences per line, under 230 characters. Real Unicode emoji at most one per line and only in some lines; never text emoticons like :3 or UwU.`;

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
