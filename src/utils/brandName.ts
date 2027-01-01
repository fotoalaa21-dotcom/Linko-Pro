function collapseConsecutiveDuplicateWords(input: string): string {
  const words = input.trim().split(/\s+/).filter(Boolean);
  const result: string[] = [];
  for (const word of words) {
    const prev = result[result.length - 1];
    if (prev && prev.toLowerCase() === word.toLowerCase()) {
      continue;
    }
    result.push(word);
  }
  return result.join(' ');
}

export function formatBrandDisplayName(rawName?: string | null, fallback = 'Linko pro'): string {
  const cleaned = collapseConsecutiveDuplicateWords(typeof rawName === 'string' ? rawName : '');
  if (!cleaned) return fallback;
  if (/^link(?:in1?|o)?(?:\s+pro)*$/i.test(cleaned)) {
    return 'Linko pro';
  }
  return cleaned;
}

export function splitBrandWordmark(rawName?: string | null): { main: string; highlight: string } {
  const display = formatBrandDisplayName(rawName, 'Linko pro');
  const words = display.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words[words.length - 1].toLowerCase() === 'pro') {
    return {
      main: words.slice(0, -1).join(' '),
      highlight: words[words.length - 1],
    };
  }
  return {
    main: display,
    highlight: '',
  };
}
