function interpolateTemplate(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    return values[key] ?? "";
  });
}

export function buildEtsySearchUrl(query: string): string {
  const directUrl = `https://www.etsy.com/search?q=${encodeURIComponent(query)}`;
  const template = process.env["ETSY_AFFILIATE_URL_TEMPLATE"];

  if (!template) return directUrl;

  return interpolateTemplate(template, {
    query,
    query_encoded: encodeURIComponent(query),
    url: directUrl,
    url_encoded: encodeURIComponent(directUrl),
  });
}

export function buildAmazonSearchUrl(query: string): string {
  const tag = process.env["AMAZON_AFFILIATE_TAG"]?.trim();
  const directUrl = new URL("https://www.amazon.com/s");

  directUrl.searchParams.set("k", query);
  if (tag) {
    directUrl.searchParams.set("tag", tag);
  }

  const finalDirectUrl = directUrl.toString();
  const template = process.env["AMAZON_AFFILIATE_URL_TEMPLATE"];

  if (!template) return finalDirectUrl;

  return interpolateTemplate(template, {
    query,
    query_encoded: encodeURIComponent(query),
    url: finalDirectUrl,
    url_encoded: encodeURIComponent(finalDirectUrl),
    tag: tag ?? "",
  });
}
