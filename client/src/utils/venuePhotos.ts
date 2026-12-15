export interface VenuePhotoInfo {
  src: string;
  alt: string;
  vvceLandmark: string;
  lineCode: string;
  colorHex: string;
  capacityLabel: string;
  highlights: string[];
}

export const VVCE_VENUE_GALLERY: VenuePhotoInfo[] = [
  {
    src: '/venues/auditorium.jpg',
    alt: 'Main Auditorium — inspired by Sri Sahukar Channaiah Auditorium, VVCE Mysuru',
    vvceLandmark: 'Sri Sahukar Channaiah Auditorium (VVCE)',
    lineCode: 'L1',
    colorHex: '#8B1E2D',
    capacityLabel: '1,000 Seats · Central Block',
    highlights: ['Tiered acoustic seating', '4K stage projection', 'Full PA & lighting rig'],
  },
  {
    src: '/venues/sports-complex.jpg',
    alt: 'Sports Complex — inspired by Sri H. Kempegowda Sports Complex, VVCE Mysuru',
    vvceLandmark: 'Sri H. Kempegowda Sports Complex (VVCE)',
    lineCode: 'SP',
    colorHex: '#15803D',
    capacityLabel: 'Indoor & Outdoor Courts',
    highlights: ['Badminton & basketball courts', 'Spectator bleachers', 'Hackathon & fest ready'],
  },
  {
    src: '/venues/seminar-hall.jpg',
    alt: 'Seminar Hall — inspired by VVCE Department Seminar Halls, Mysuru',
    vvceLandmark: 'VVCE Department Seminar Halls',
    lineCode: 'L2',
    colorHex: '#A66E12',
    capacityLabel: '50 – 150 Seats · Academic Blocks',
    highlights: ['Dual projection display', 'Digital smart podium', 'Acoustic glass paneling'],
  },
];

export function getVenuePhoto(venueName: string): VenuePhotoInfo {
  const lower = venueName.toLowerCase();
  if (lower.includes('auditorium')) {
    return VVCE_VENUE_GALLERY[0];
  }
  if (lower.includes('sport') || lower.includes('complex') || lower.includes('court') || lower.includes('ground')) {
    return VVCE_VENUE_GALLERY[1];
  }
  return {
    ...VVCE_VENUE_GALLERY[2],
    lineCode: lower.includes('2') ? 'L3' : lower.includes('conference') ? 'L4' : 'L2',
    colorHex: lower.includes('2') ? '#A66E12' : lower.includes('conference') ? '#6C4AB6' : '#17A2A2',
  };
}
