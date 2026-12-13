export function field(input: unknown, key: string) {
  if (typeof input === "object" && input !== null && key in input) {
    return Reflect.get(input, key);
  }

  return undefined;
}

export function songTitles(input: unknown) {
  const songs = field(input, "songs");

  if (!Array.isArray(songs)) {
    return [];
  }

  return songs.flatMap((entry) => {
    const song = field(entry, "song");

    return typeof song === "string" ? [song] : [];
  });
}

export function songArtists(input: unknown) {
  const songs = field(input, "songs");

  if (!Array.isArray(songs)) {
    return [];
  }

  return songs.map((entry) => {
    const artist = field(entry, "artist");

    return typeof artist === "string" ? artist : undefined;
  });
}

export function playlistSources(input: unknown) {
  const sources = field(input, "sources");
  const result: { kind: "artist" | "genre"; value: string }[] = [];

  if (!Array.isArray(sources)) {
    return result;
  }

  for (const source of sources) {
    const artist = field(source, "artist");
    const genre = field(source, "genre");

    if (typeof artist === "string") {
      result.push({ kind: "artist", value: artist });
    } else if (typeof genre === "string") {
      result.push({ kind: "genre", value: genre });
    }
  }

  return result;
}
