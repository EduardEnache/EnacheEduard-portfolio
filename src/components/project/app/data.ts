/** The app content the showcase screens share. Everything is read off the app (captures, its source) or the one real listing;
 *  the photos are CC0 stand-ins (Wikimedia Commons, from Unsplash's CC0 era), never the listings' own. */
import living from '../../../assets/anuntulcasei/flat-living.webp';
import kitchen from '../../../assets/anuntulcasei/flat-kitchen.webp';
import bedroom from '../../../assets/anuntulcasei/flat-bedroom.webp';
import sofa from '../../../assets/anuntulcasei/card-sofa.webp';
import view from '../../../assets/anuntulcasei/card-view.webp';
import table from '../../../assets/anuntulcasei/card-table.webp';
import brick from '../../../assets/anuntulcasei/card-brick.webp';

export const flat = { living, kitchen, bedroom };

const src = (code: string, name: string, price = '105 000 €') => ({ code, name, price, dear: price !== '105 000 €' });
/** "Disponibil pe" of the Titan flat, in the app's order. */
export const sources = [
  src('HMZ', 'homezz.ro'), src('LJM', 'lajumate.ro'), src('RMO', 'romimo.ro'), src('AT', 'Anunțul Telefonic'),
  src('IMO', 'imobiliare.ro'), src('P24', 'Publi24'), src('OLX', 'OLX', '115 000 €'), src('STO', 'Storia', '115 000 €'),
];
export const flatTitle = 'Apartament 3 camere în Titan, Sectorul 3';

export const cards = [
  { price: '135 900 €', ppm: '2 831 €/m²', spec: '2 cam. · 48 m² · et. 6/8', zone: 'Crângași, Sector 6', line: 'M1', metro: 'Crângași · 6 min pe jos', codes: ['OLX'], photo: sofa },
  { price: '143 694 €', ppm: '1 671 €/m²', spec: '3 cam. · 86 m² · et. 1', zone: 'Theodor Pallady, Sector 3', line: 'M3', metro: 'Nicolae Teclu · 24 min pe jos', codes: ['OLX'], photo: view },
  { price: '99 900 €', ppm: '1 998 €/m²', spec: '2 cam. · 50 m² · et. 4/8', zone: 'Olteniței, Sector 4', line: 'M2', metro: 'Piața Sudului · 23 min pe jos', codes: ['HMZ', 'OLX', 'STO', 'P24', 'RMO'], photo: table },
  { price: '114 000 €', ppm: '2 036 €/m²', spec: '2 cam. · 56 m² · et. P', zone: 'Dobroești · Ilfov', line: '', metro: '', codes: ['OLX'], photo: brick },
];

/** The home page's "newest apartments" box: price, per m², the facts, where from. */
export const newest = [
  ['135 900 €', '2 831 €/m²', '2 cam. · 48 m² · et. 6/8 · Crângași, Sector 6', 'OLX'],
  ['143 694 €', '1 671 €/m²', '3 cam. · 86 m² · et. 1 · Theodor Pallady, Sector 3', 'OLX'],
  ['99 900 €', '1 998 €/m²', '2 cam. · 50 m² · et. 4/8 · Olteniței, Sector 4', 'pe 5 site-uri'],
  ['114 000 €', '2 036 €/m²', '2 cam. · 56 m² · et. P · Dobroești · Ilfov', 'OLX'],
  ['133 100 €', '2 511 €/m²', '2 cam. · 53 m² · et. P/10 · Militari, Sector 6', 'Anunțul Telefonic'],
  ['150 000 €', '2 206 €/m²', '3 cam. · 68 m² · et. 9/9 · Dristor, Sector 3', 'Anunțul Telefonic'],
];
export const portals = ['OLX', 'Storia', 'Publi24', 'imobiliare.ro', 'Anunțul Telefonic', 'lajumate.ro', 'homezz.ro', 'romimo.ro'];
export const types = ['Apartamente', 'Garsoniere', 'Case și vile', 'Terenuri'];
export const chips = ['sub 80 000 €', '80 000–120 000 €', '120 000–200 000 €', 'peste 200 000 €', '1 cam.', '2 cam.', '3 cam.', '4+ cam.', 'Nou · 24 h', 'Preț scăzut', 'Lângă metrou'];
export const sectors = ['Sector 1', 'Sector 2', 'Sector 3', 'Sector 4', 'Sector 5', 'Sector 6', 'Ilfov'];
/** Price histogram of the filter panel, bar heights traced from the app (of 44). */
export const hist = [2, 2, 3, 11, 21, 35, 38, 36, 44, 37, 33, 23, 17, 15, 13, 12, 10, 6, 7, 7, 6, 4, 5, 3, 3, 3, 4, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 23];

/** /preturi/titan: [label, listings, median price, median per m²]. */
export const prices = [
  { title: 'După tipul proprietății', caption: 'Anunțuri active în zona Titan', head: 'Tip', rows: [['Apartamente', '1 551', '119 000 €', '1 990 €/m²'], ['Garsoniere', '388', '64 000 €', '2 060 €/m²'], ['Case', '84', '353 000 €', '2 040 €/m²'], ['Terenuri', '32', '315 000 €', '360 €/m²']] },
  { title: 'Apartamente după numărul de camere', caption: 'Apartamente în zona Titan', head: 'Camere', rows: [['2 camere', '858', '109 000 €', '2 030 €/m²'], ['3 camere', '578', '128 000 €', '1 930 €/m²'], ['4+ camere', '113', '175 000 €', '1 980 €/m²']] },
  { title: 'Bloc nou sau mai vechi', caption: 'Apartamente în zona Titan, după anul construcției', head: 'Construcție', rows: [['Înainte de 1977', '699', '114 000 €', '1 960 €/m²'], ['1977–1989', '211', '119 000 €', '2 020 €/m²'], ['1990–1999', '30', '121 000 €', '1 940 €/m²'], ['Bloc nou', '280', '128 000 €', '1 970 €/m²']] },
];
export const pricesIntro = 'Prețul median al unui apartament în zona Titan este 119 000 €, adică 1 990 €/m². Cifrele sunt calculate din 1 551 de anunțuri active de apartamente, adunate de pe mai multe site-uri, și se schimbă odată cu ele.';
export const pricesNote = 'Prețurile sunt cele din anunțurile active, nu prețuri de tranzacție.';

export const icon = {
  out: 'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 2.2C19.5 15.4 12 20 12 20z',
  back: 'M15 6l-6 6 6 6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4',
  moon: 'M20 14.5A8 8 0 0 1 9.500 4a8 8 0 1 0 10.5 10.5z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  book: 'M6 4h12v16l-6-4-6 4z',
};

/** The drawn areas of frame 4, in the captured map boxes' own px: around Titan, in the east. */
export const DESK_ZONE: [number, number][] = [[590, 388], [702, 338], [816, 372], [838, 476], [752, 546], [646, 522], [598, 466]];
export const PHONE_ZONE: [number, number][] = [[196, 300], [300, 262], [366, 330], [372, 440], [286, 492], [208, 436]];
