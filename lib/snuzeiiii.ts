// Verified public destination for Snuzeiiii Search.
export const SNUZEIIII_SEARCH_URL = 'https://snuzeiiii.auronixcommerce.com/';
export const snuzeiiiiQuery = (query: string, type = 'web') => `${SNUZEIIII_SEARCH_URL}search?${new URLSearchParams({ q: query, ...(type === 'web' ? {} : { type }) })}`;
