const TIMEOUT = 15_000;

export interface Video {
  id: string;
  url: string;
  title: string;
  channel: string;
  /** Null when YouTube didn't show it to the server. */
  description: string | null;
}

/** The id in any kind of YouTube link: watch, youtu.be, Shorts, live or embed. */
export function videoId(link: string): string | null {
  const text = link.trim();
  if (!URL.canParse(text)) return null;
  const url = new URL(text);
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const [first, second] = url.pathname.split("/").filter(Boolean);
  const id =
    host === "youtu.be" ? first
    : host === "youtube.com" || host === "youtube-nocookie.com"
      ? ["shorts", "live", "embed"].includes(first) ? second : url.searchParams.get("v")
      : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

export const videoUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Reads a public video. Throws an Error whose message can be shown to the user. */
export async function readVideo(id: string): Promise<Video> {
  const url = videoUrl(id);
  const about = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!about.ok) throw new Error("YouTube has no public video at that link. It may be private or deleted.");
  const { title, author_name: channel } = await about.json();

  const description = await readDescription(url).catch((error) => {
    console.error("Couldn't read the video description:", error);
    return null;
  });
  return { id, url, title, channel, description };
}

/** YouTube has no keyless way to ask for a description, so it is taken from the data inside the page. */
async function readDescription(url: string): Promise<string | null> {
  const page = await fetch(url, { headers: { "accept-language": "en" }, signal: AbortSignal.timeout(TIMEOUT) });
  return descriptionFrom(await page.text());
}

export function descriptionFrom(html: string): string | null {
  const data = /var ytInitialData = (\{[^]*?\});<\/script>/.exec(html);
  if (!data) return null;
  const find = (value: unknown): string | null => {
    if (!value || typeof value !== "object") return null;
    for (const [key, child] of Object.entries(value)) {
      if (key === "attributedDescription" || key === "attributedDescriptionBodyText") {
        if (typeof child?.content === "string") return child.content;
      }
      const found = find(child);
      if (found !== null) return found;
    }
    return null;
  };
  return find(JSON.parse(data[1]));
}

/** The video's picture, largest first. Null if there is none. */
export async function fetchThumbnail(id: string): Promise<{ bytes: Buffer; type: string } | null> {
  for (const size of ["maxresdefault", "hqdefault"]) {
    try {
      const response = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`, { signal: AbortSignal.timeout(TIMEOUT) });
      if (response.ok) return { bytes: Buffer.from(await response.arrayBuffer()), type: "image/jpeg" };
    } catch (error) {
      console.error("Couldn't fetch the video's picture:", error);
    }
  }
  return null;
}
