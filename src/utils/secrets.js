/**
 * "Things to try in this office": the hidden features of the site as a checklist.
 * Each secret is marked as found where it happens (services/secretsStore.js); the Home page
 * shows the list with hints. Pure data and functions, no React.
 */

/**
 * The secrets in the order the checklist shows them. `link` is optional: features that live
 * in the navbar are on every page, so their hint says where to look instead.
 * `link.to` is a route, or an anchor on the Home page ('#floor-plan').
 */
export const SECRETS = [
  {
    id: 'fire-drill',
    title: "Dwight's fire drill",
    hint: 'There is a red lever on the bullpen wall of the floor plan. Dwight would want you to pull it.',
    link: { to: '#floor-plan', label: 'Find the bullpen' },
  },
  {
    id: 'casino',
    title: 'Casino Night',
    hint: 'Somebody set up a slot machine in the warehouse. Pull the lever and let it pick an episode.',
    link: { to: '/casino', label: 'Go to Casino Night' },
  },
  {
    id: 'infinity',
    title: 'Dunder Mifflin Infinity',
    hint: 'Ryan relaunched the website. Press ∞ next to the pumpkin in the navbar (on a phone, it is in the menu).',
  },
  {
    id: 'parkour',
    title: 'Parkour!',
    hint: 'Press 🎤 and shout “parkour”, or press 🤸 if you would rather not shout at your computer.',
  },
  {
    id: 'wuphf',
    title: 'WUPHF',
    hint: "Ryan's other big idea. Press WUPHF! in the navbar to reach everyone, everywhere, at once.",
  },
  {
    id: 'jello',
    title: 'The stapler in Jell-O',
    hint: 'Jim did it again. Look for something wobbly on Dwight’s desk in the Employees section.',
    link: { to: '/employees', label: 'Visit the employees' },
  },
  {
    id: 'dundies',
    title: 'Every Dundie',
    hint: 'Open every envelope at this year’s award show, all the way to the last winner.',
    link: { to: '/dundies', label: 'Go to the Dundies' },
  },
]

export const SECRET_IDS = SECRETS.map((secret) => secret.id)
const KNOWN = new Set(SECRET_IDS)

/**
 * Validates what was stored: an array of known ids, without duplicates.
 * Anything else (old data, hand edits, ids of secrets that no longer exist) is dropped.
 * @returns {string[]}
 */
export function parseFound(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id) => KNOWN.has(id)))]
}

/**
 * Adds a secret to the found list. Unknown or already found ids return the same array,
 * so the store does not write or re-render for nothing.
 * @param {string[]} found
 * @param {string} id
 */
export function markSecret(found, id) {
  if (!KNOWN.has(id) || found.includes(id)) return found
  return [...found, id]
}

/** How many of the current secrets are in the found list. */
export function countFound(found) {
  return new Set(found.filter((id) => KNOWN.has(id))).size
}
