// Make user input safe to use inside a regular expression
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function pagination(query, { defaultLimit = 50, maxLimit = 200 } = {}) {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  return { limit, page, skip: (page - 1) * limit };
}

// Copy only the listed fields from a request body
export function pick(body, fields) {
  return Object.fromEntries(
    fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]),
  );
}
