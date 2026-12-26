import { drawings } from '../data/drawings';
import styles from '../styles/machines.css?raw';

/* Kept out of the page itself so the first download stays small; fetched as the reader gets near. */
export const GET = () =>
  Response.json({
    styles,
    drawings: Object.fromEntries(Object.entries(drawings).map(([name, draw]) => [name, draw()])),
  });
