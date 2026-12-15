export interface VenuePhotoInfo {
  src: string;
  alt: string;
  vvceLandmark: string;
  lineCode: string;
  colorHex: string;
  textColor: string;
  capacityLabel: string;
  highlights: string[];
}

export const VVCE_VENUE_GALLERY: VenuePhotoInfo[] = [
  {
    src: '/venues/auditorium.jpg',
    alt: 'Main Auditorium — Sri Sahukar Channaiah Auditorium, VVCE Mysuru',
    vvceLandmark: 'Sri Sahukar Channaiah Auditorium (VVCE)',
    lineCode: 'L1',
    colorHex: '#E4572E',
    textColor: '#FFFFFF',
    capacityLabel: '1,000 Seats · Central Block',
    highlights: ['Tiered acoustic seating', '4K stage projection', 'Full PA & lighting rig'],
  },
  {
    src: '/venues/sports-complex.jpg',
    alt: 'Sports Complex — Sri H. Kempegowda Sports Complex, VVCE Mysuru',
    vvceLandmark: 'Sri H. Kempegowda Sports Complex (VVCE)',
    lineCode: 'SP',
    colorHex: '#17A2A2',
    textColor: '#FFFFFF',
    capacityLabel: 'Indoor & Outdoor Courts',
    highlights: ['Badminton & basketball courts', 'Spectator bleachers', 'Hackathon & fest ready'],
  },
  {
    src: '/venues/seminar-hall.jpg',
    alt: 'Seminar Hall — VVCE Department Seminar Halls, Mysuru',
    vvceLandmark: 'VVCE Department Seminar Halls',
    lineCode: 'L2',
    colorHex: '#F2B134',
    textColor: '#151A2D',
    capacityLabel: '50 – 150 Seats · Academic Blocks',
    highlights: ['Dual projection display', 'Digital smart podium', 'Acoustic glass paneling'],
  },
];

export function getVenuePhoto(venueName: string): VenuePhotoInfo {
  const lower = venueName.toLowerCase();
  if (lower.includes('auditorium')) return VVCE_VENUE_GALLERY[0];
  if (lower.includes('sport') || lower.includes('complex')) return VVCE_VENUE_GALLERY[1];
  return VVCE_VENUE_GALLERY[2];
}
