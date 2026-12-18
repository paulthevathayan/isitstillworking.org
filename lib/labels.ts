// Shared words and helpers used across pages.

export type Status = 'yes' | 'kind_of' | 'no';
export type Shown = Status | 'gone'; // "gone" = passed on (don't have it any more)
export type LeftHow = 'sold' | 'gave_away' | 'recycled' | 'other';

export const LABEL: Record<Shown, string> = {
  yes: 'Working',
  kind_of: 'Kind of',
  no: 'Stopped',
  gone: 'Passed on',
};

export const HOWS: Record<LeftHow, string> = {
  sold: 'Sold it',
  gave_away: 'Gave it away',
  recycled: 'Recycled',
  other: 'Other',
};

export const SOURCE: Record<string, string> = {
  added: 'added to list',
  edited: 'changed by you',
  email: 'yearly email',
  left: 'when it left you',
};

export const CONSENT_WORDING =
  'Email me once a year to ask if my things still work. Stop any time.';

export const thisYear = () => new Date().getFullYear();

export type ItemFact = {
  id: string;
  owner_id: string;
  product_id: string;
  year_bought: number;
  month_bought: number | null;
  bought_new: boolean;
  year_made: number | null;
  still_have: boolean;
  left_how: LeftHow | null;
  year_left: number | null;
  year_stopped: number | null;
  notes: string;
  notes_public: boolean;
  notes_hidden: boolean;
  created_at: string;
  make: string;
  model: string;
  slug: string;
  category: string;
  status: Status;
  age_years: number;
};

export const shown = (i: Pick<ItemFact, 'still_have' | 'status'>): Shown =>
  i.still_have ? i.status : 'gone';

// Categories people choose from when adding a new product. Add to this list to offer more.
export const CATEGORIES = [
  'Phones',
  'Laptops and computers',
  'Tablets',
  'E-readers',
  'Headphones and speakers',
  'TVs',
  'Cameras',
  'Games consoles',
  'Coffee machines',
  'Kitchen appliances',
  'Washing machines and dryers',
  'Dishwashers',
  'Fridges and freezers',
  'Vacuums',
  'Furniture',
  'Tools',
  'Bikes',
  'Clothing and shoes',
  'Bags and luggage',
  'Other',
] as const;

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Mar 2021", or just "2021" when the month wasn't given.
export const gotWhen = (i: { year_bought: number; month_bought: number | null }) =>
  i.month_bought ? `${MONTHS[i.month_bought - 1]} ${i.year_bought}` : String(i.year_bought);
