import { shuffle, sourceOf, type InkyLine } from "./inky-client";

const openers: Record<string, string[]> = {
  article: [
    "I followed a link in here once. Took me four hours to get back. I know a lot about trains now.",
    "I asked him to cut a paragraph. He wrote a footnote explaining why he couldn’t.",
  ],
  "/": [
    "I asked for a corner office. Scroll down. My office comes with us.",
    "I typed ‘help’ into the terminal on the desk. It told me how to use the terminal. I’m still in here.",
    "Niklas gave me a button that says ‘Do not press’. I give you about six seconds.",
  ],
  "/projects/": [
    "Every time he says ‘there must be a tool for this’, I scoot over to make room for another project.",
    "I asked which project was his favorite. He went very quiet and opened a new folder.",
  ],
  "/posts/": [
    "These all started life as ‘a quick note so I don’t forget’. One of them has a table of contents.",
    "I do the proofreading. If you see a typo, that’s where the glass was dirty on my side.",
  ],
  "/reading/": [
    "I use one arm as a bookmark. That was three years ago. I’d quite like it back.",
    "I lent him a book about finishing things. I’d love to tell you how that went.",
  ],
  "/listening/": [
    "He listens at double speed. I thought the guests were being chased.",
    "I went on a podcast once. They edited out the water and that was my whole interview.",
  ],
  "/reviews/": [
    "I gave a book five stars once. They were still stuck to the cover when I returned it.",
    "I judge books by their covers. Mostly by how long they keep the water out.",
  ],
  "/archive/": [
    "Careful with the old posts. Some of those links are load-bearing.",
    "There’s a screenshot in here of a website with no cookie banner. I miss that website.",
  ],
  "/about/": [
    "I’m just checking whether I made it onto the CV this time.",
    "I’m one of his references. If anyone calls, I’m supposed to say ‘excellent under pressure’.",
  ],
};

const jokes = [
  "I waved at someone on a video call and accidentally voted eight times. We’re moving to Berlin.",
  "I can open a jar from the inside. I still need someone from IT to open a shared folder.",
  "I’m banned from doing estimates. Apparently ‘about this big’ is confusing when you have eight arms.",
  "I put a little castle in the tank. The rent went up.",
  "My password is the last thing I walked across. Hang on, I’ll do it again.",
  "I got a standing desk. We’ve been looking at each other all morning.",
  "I changed my status to ‘deep work’. Somebody tapped on the glass to ask how it was going.",
  "I tried to quit. They gave me a tiny cardboard box and I got in.",
  "I asked for a raise. They put my tank on two books.",
  "I have three hearts. A very small ‘can we talk?’ just stopped all of them.",
  "The team sent me a get-well card. I was out of office for eleven minutes. I’d gone behind the rock.",
  "My rubber duck just asked if we could talk about something other than me for once.",
  "I asked for a second monitor. Now there are two people watching me.",
  "Someone labeled the cable ‘DO NOT UNPLUG’. I’d been wondering how to get everyone back in the office.",
  "I joined a call from the aquarium. For forty minutes everyone thought I was somebody’s background.",
  "I fixed a bug while I was asleep. It was still there when I woke up, but I remember feeling very good about it.",
  "We did a trust fall. I forgot to let go of the ceiling.",
  "I finally tracked down the author of that awful workaround. I’m going to give myself a chance to explain.",
  "They asked me to stop bringing work home. I live on the website.",
  "I can turn any color I want. The designer put a little eyedropper on my head and said ‘close’.",
];

// Keep the routine going across Astro navigations, without saving anything about a reader.
export function createRoutine() {
  const openings = new Map<string, string[]>();
  const headlines = new Set<string>();
  let bag: string[] = [];
  let previous = "";
  let turns = 0;
  let danced = false;
  let lastPage = "";

  return (path: string, playing: boolean, news: InkyLine[]): InkyLine => {
    if (playing && !danced) {
      danced = true;
      return { comment: "Oh good, the radio. I’ve been doing this in silence and people thought I needed help." };
    }
    const key = path.startsWith("/posts/") && path !== "/posts/" ? "article" : path;
    if (path !== lastPage) {
      lastPage = path;
      if (openers[key]) {
        if (!openings.has(key)) openings.set(key, shuffle(openers[key]));
        const opener = openings.get(key)!.pop();
        if (opener) return { comment: opener };
      }
    }

    // Leave room for a sourced news joke, even if the headlines arrived after the first click.
    if (++turns % 4 === 0) {
      const fresh = news.filter(line => sourceOf(line) && !headlines.has(line.comment));
      if (fresh.length) {
        const line = fresh[Math.floor(Math.random() * fresh.length)];
        headlines.add(line.comment);
        return line;
      }
    }
    if (!bag.length) {
      bag = shuffle(jokes);
      if (bag.at(-1) === previous) bag.unshift(bag.pop()!);
    }
    previous = bag.pop()!;
    return { comment: previous };
  };
}

export const nextJoke = createRoutine();
