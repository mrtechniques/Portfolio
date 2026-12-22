export interface SectionTheme {
  name: string;
  primary: string;
  bgHex: string;
  fogHex: string;
  gridHex: string;
}

export const SECTION_THEMES: SectionTheme[] = [
  {
    name: 'Blue',
    primary: '#38bdf8',
    bgHex: '#040b1e',
    fogHex: '#06112c',
    gridHex: '#1d4ed8',
  },
  {
    name: 'Purple',
    primary: '#a78bfa',
    bgHex: '#0f0820',
    fogHex: '#150b2e',
    gridHex: '#7c3aed',
  },
  {
    name: 'Pink',
    primary: '#f472b6',
    bgHex: '#1a0717',
    fogHex: '#250a20',
    gridHex: '#db2777',
  },
  {
    name: 'Orange',
    primary: '#fb923c',
    bgHex: '#1a0d06',
    fogHex: '#241208',
    gridHex: '#ea580c',
  },
  {
    name: 'Monochrome',
    primary: '#e2e8f0',
    bgHex: '#090b10',
    fogHex: '#0d1017',
    gridHex: '#475569',
  },
];

export const CHAPTER_SPACING = 34; // World units between chapters along -Z
export const INTRO_Z = -18;
export const FIRST_CHAPTER_Z = -58;
