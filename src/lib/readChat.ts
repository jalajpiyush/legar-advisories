export async function readChat(
  response: Response,
  progress: (text: string) => void,
) {
  if (!response.headers.get("content-type")?.includes("application/x-ndjson"))
    return response.json();
  if (!response.body) throw Error("Empty response");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw Error("Response interrupted. Retry your draft.");
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.error) throw Error(event.error);
        if (event.message) return event;
        if (event.delta) {
          text += event.delta;
          progress(text);
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
