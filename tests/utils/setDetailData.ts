export type SetDetailData = ReturnType<typeof describeSetDetail>;

// Ids and slugs are unique per worker, so parallel browser projects never share rows.
export function describeSetDetail() {
  const suffix = crypto.randomUUID().slice(0, 8);
  const festivalSlug = `test-set-detail-${suffix}`;
  const setsPath = `/festivals/${festivalSlug}/editions/2025/sets`;

  return {
    festivalId: crypto.randomUUID(),
    festivalSlug,
    editionId: crypto.randomUUID(),
    stage: { id: crypto.randomUUID(), name: `Detail Stage ${suffix}` },
    artist: {
      id: crypto.randomUUID(),
      name: `[TEST] Detail Artist ${suffix}`,
      slug: `test-detail-artist-${suffix}`,
      spotifyUrl: `https://open.spotify.com/artist/${suffix}`,
      soundcloudUrl: `https://soundcloud.com/${suffix}`,
    },
    genre: "Techno",
    timedSet: describeSet("Timed", suffix, setsPath, {
      start: "2025-08-08T20:00:00Z",
      end: "2025-08-08T21:30:00Z",
    }),
    untimedSet: describeSet("Untimed", suffix, setsPath, {
      start: null,
      end: null,
    }),
  };
}

function describeSet(
  kind: string,
  suffix: string,
  setsPath: string,
  time: { start: string | null; end: string | null },
) {
  const slug = `test-detail-${kind.toLowerCase()}-${suffix}`;

  return {
    id: crypto.randomUUID(),
    name: `[TEST] Detail ${kind} Set ${suffix}`,
    slug,
    path: `${setsPath}/${slug}`,
    ...time,
  };
}
