type Release = {
  version: string;
  title: string;
  changes: string[];
};

export function parseUpdates(markdown: string): Release[] {
  const releases: Release[] = [];
  for (const section of markdown.split(/^###\s+/m).slice(1)) {
    const [heading, ...lines] = section.trim().split(/\r?\n/);
    const match = /^(\d+\.\d+\.\d+)\s*·\s*(.+)$/.exec(heading);
    if (!match) continue;

    const changes = lines
      .map((line) => line.trim().replace(/^[-*]\s+/, ""))
      .filter(Boolean);
    if (changes.length) releases.push({ version: match[1], title: match[2], changes });
  }
  return releases;
}
