import { drawings } from '../data/drawings';

/* Kept out of the page itself so the first download stays small; fetched as the reader gets near. */
export const GET = () =>
  new Response(
    JSON.stringify(Object.fromEntries(Object.entries(drawings).map(([k, f]) => [k, f()]))),
  );
