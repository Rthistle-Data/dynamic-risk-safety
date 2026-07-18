/**
 * Safety manuals & work procedures available in the document library.
 * Packaged under /library/manuals/
 */

export interface ManualDoc {
  id: string
  title: string
  fileName: string
  href: string
  category: 'Safety Manual' | 'Work Procedure' | 'Policy'
  description: string
}

export const SEEDED_MANUALS: ManualDoc[] = [
  {
    id: 'man-hse-07',
    title: '07 HSE Manual',
    fileName: '07 HSE Manual.pdf',
    href: `/library/manuals/${encodeURIComponent('07 HSE Manual.pdf')}`,
    category: 'Safety Manual',
    description: 'Core HSE manual for field and office operations.',
  },
  {
    id: 'man-ehs-2017',
    title: 'EHS Manual 2017–2018',
    fileName: 'EHS - 2017-2018 EHS Manual.pdf',
    href: `/library/manuals/${encodeURIComponent('EHS - 2017-2018 EHS Manual.pdf')}`,
    category: 'Safety Manual',
    description: 'Legacy EHS manual retained for reference and transition.',
  },
  {
    id: 'man-oj-hse',
    title: 'OJ HSE Safety Manual (Rev Jan 2022)',
    fileName: 'OJ  - HSE Safety Manual   Rev  Jan 2022 (1) (1).pdf',
    href: `/library/manuals/${encodeURIComponent('OJ  - HSE Safety Manual   Rev  Jan 2022 (1) (1).pdf')}`,
    category: 'Safety Manual',
    description: 'Project HSE safety manual — primary field reference.',
  },
]
