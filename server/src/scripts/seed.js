import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';
import Comment from '../models/Comment.js';

const PHOTO_BANK = {
  streetlight: {
    before: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1000&q=80',
  },
  pothole: {
    before: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=80',
  },
  water_outage: {
    before: 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=1000&q=80',
  },
  drainage: {
    before: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=1000&q=80',
  },
  electrical: {
    before: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
  },
  hostel_maintenance: {
    before: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
  },
  waste: {
    before: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1000&q=80',
  },
  other: {
    before: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
    after: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
  },
};

function daysAgo(days, extraHours = 0) {
  return new Date(Date.now() - days * 86400000 - extraHours * 3600000);
}

const RAW_ISSUES = [
  // CLUSTER 1: North Campus / Hostel Block B (Center: 13.03580, 77.59700)
  {
    ticketCode: 'CL-2026-0001',
    title: 'Streetlight pole #14 flickering and out near Hostel Block B entrance',
    description: 'The sodium vapor lamp outside Hostel Block B west stairwell has been dark for 3 nights, creating a blind spot along the pedestrian walkway.',
    category: 'streetlight',
    severity: 'high',
    status: 'open',
    lat: 13.03582,
    lng: 77.59704,
    addressLabel: 'Hostel Block B West Walkway, Pole #14',
    zone: 'Hostel Block B',
    upvoteCount: 34,
    duplicateReportsCount: 7,
    daysOld: 2,
  },
  {
    ticketCode: 'CL-2026-0002',
    title: 'Exposed junction box cover broken beside Hostel Block B cycle stand',
    description: 'Metal access plate on the 240V feeder box is unbolted and hanging open next to the student bicycle parking rack.',
    category: 'electrical',
    severity: 'critical',
    status: 'in_progress',
    lat: 13.03574,
    lng: 77.59692,
    addressLabel: 'Hostel Block B Cycle Stand Feeder Box',
    zone: 'Hostel Block B',
    upvoteCount: 42,
    duplicateReportsCount: 9,
    daysOld: 4,
  },
  {
    ticketCode: 'CL-2026-0003',
    title: 'Stormwater grate clogged outside Block B mess courtyard',
    description: 'Dry leaves and gravel have sealed the grate causing ankle-deep water stagnation after evening showers.',
    category: 'drainage',
    severity: 'medium',
    status: 'acknowledged',
    lat: 13.03595,
    lng: 77.59718,
    addressLabel: 'Hostel Block B Mess Courtyard Drain',
    zone: 'Hostel Block B',
    upvoteCount: 19,
    duplicateReportsCount: 3,
    daysOld: 3,
  },

  // CLUSTER 2: Indiranagar 100ft Rd (Center: 12.97840, 77.64080)
  {
    ticketCode: 'CL-2026-0004',
    title: 'Deep asphalt pothole on 100ft Road northbound lane near 12th Main',
    description: 'Roughly 1.2m wide crater formed after utility trenching; two-wheelers are swerving abruptly into adjacent traffic.',
    category: 'pothole',
    severity: 'critical',
    status: 'open',
    lat: 12.97842,
    lng: 77.64083,
    addressLabel: '100ft Road & 12th Main Junction, Indiranagar',
    zone: 'Indiranagar 100ft Rd',
    upvoteCount: 39,
    duplicateReportsCount: 8,
    daysOld: 1,
  },
  {
    ticketCode: 'CL-2026-0005',
    title: 'Overflowing municipal waste bin beside 12th Main bus shelter',
    description: 'Dry and wet waste bags have spilled onto the footpath for 48 hours attracting stray dogs.',
    category: 'waste',
    severity: 'high',
    status: 'in_progress',
    lat: 12.97831,
    lng: 77.64071,
    addressLabel: '12th Main Bus Shelter, Indiranagar 100ft Rd',
    zone: 'Indiranagar 100ft Rd',
    upvoteCount: 27,
    duplicateReportsCount: 5,
    daysOld: 2,
  },

  // CLUSTER 3: Main Gate / Hebbal Campus Approach (Center: 13.03420, 77.59550)
  {
    ticketCode: 'CL-2026-0006',
    title: 'Main Gate boom barrier sensor failing during peak entry hours',
    description: 'RFID reader stalls intermittently causing vehicle queues onto the service road between 8:30 AM and 9:30 AM.',
    category: 'other',
    severity: 'high',
    status: 'open',
    lat: 13.03423,
    lng: 77.59553,
    addressLabel: 'Campus Main Gate Security Lane 1',
    zone: 'Main Gate',
    upvoteCount: 22,
    duplicateReportsCount: 4,
    daysOld: 1,
  },
  {
    ticketCode: 'CL-2026-0007',
    title: 'Broken drinking water kiosk tap at Main Gate security booth',
    description: 'Valve spindle snapped, leading to continuous potable water wastage and slippery tiles.',
    category: 'water_outage',
    severity: 'medium',
    status: 'acknowledged',
    lat: 13.03414,
    lng: 77.59544,
    addressLabel: 'Main Gate Visitor Waiting Pavilion',
    zone: 'Main Gate',
    upvoteCount: 14,
    duplicateReportsCount: 2,
    daysOld: 3,
  },

  // NORTH CAMPUS ACTIVE & RESOLVED ISSUES
  {
    ticketCode: 'CL-2026-0008',
    title: 'Zero water pressure on 3rd floor Academic Block North washrooms',
    description: 'Overhead tank booster pump tripped; restrooms on floors 3 and 4 have had no supply since 07:00.',
    category: 'water_outage',
    severity: 'critical',
    status: 'in_progress',
    lat: 13.0372,
    lng: 77.5984,
    addressLabel: 'Academic Block North, 3rd Floor Core',
    zone: 'North Campus',
    upvoteCount: 31,
    duplicateReportsCount: 6,
    daysOld: 1,
  },
  {
    ticketCode: 'CL-2026-0009',
    title: 'Library Annex corridor LED battens flickering continuously',
    description: 'Four consecutive overhead fixtures above the quiet reading tables strobe at 10Hz.',
    category: 'electrical',
    severity: 'low',
    status: 'open',
    lat: 13.0369,
    lng: 77.5991,
    addressLabel: 'Central Library Annex, East Wing',
    zone: 'North Campus',
    upvoteCount: 9,
    duplicateReportsCount: 1,
    daysOld: 5,
  },
  {
    ticketCode: 'CL-2026-0010',
    title: 'Hostel Block A laundry room drain backing up greywater',
    description: 'Floor trap in washing bay #2 overflows onto the corridor whenever three machines drain simultaneously.',
    category: 'hostel_maintenance',
    severity: 'high',
    status: 'acknowledged',
    lat: 13.0364,
    lng: 77.5961,
    addressLabel: 'Hostel Block A Ground Floor Laundry',
    zone: 'Hostel Block A',
    upvoteCount: 24,
    duplicateReportsCount: 4,
    daysOld: 4,
  },
  {
    ticketCode: 'CL-2026-0011',
    title: 'Sunken manhole cover creating sharp lip near Sports Complex turn',
    description: 'Cast-iron frame sits 7cm below the road surface directly on the cycling lane line.',
    category: 'pothole',
    severity: 'high',
    status: 'open',
    lat: 13.0381,
    lng: 77.5959,
    addressLabel: 'Sports Complex Ring Road Curve',
    zone: 'North Campus',
    upvoteCount: 18,
    duplicateReportsCount: 2,
    daysOld: 6,
  },
  {
    ticketCode: 'CL-2026-0012',
    title: 'E-waste & cardboard pileup behind Innovation Lab loading bay',
    description: 'Packing crates and old monitor cartons stacked beside the fire exit door.',
    category: 'waste',
    severity: 'medium',
    status: 'in_progress',
    lat: 13.0366,
    lng: 77.5998,
    addressLabel: 'Innovation Lab Rear Service Bay',
    zone: 'North Campus',
    upvoteCount: 12,
    duplicateReportsCount: 1,
    daysOld: 3,
  },
  {
    ticketCode: 'CL-2026-0013',
    title: 'Hostel Block B Room 214 ceiling seepage near AC condensate line',
    description: 'Damp patch spreading across plaster above study desk; condensation pipe appears disconnected.',
    category: 'hostel_maintenance',
    severity: 'medium',
    status: 'open',
    lat: 13.0355,
    lng: 77.5976,
    addressLabel: 'Hostel Block B, 2nd Floor South Wing',
    zone: 'Hostel Block B',
    upvoteCount: 7,
    duplicateReportsCount: 0,
    daysOld: 2,
  },
  {
    ticketCode: 'CL-2026-0014',
    title: 'Dark footpath stretch between Cafeteria and Amphitheatre',
    description: 'Two bollard lights knocked loose, leaving stairs unlit after 6:30 PM.',
    category: 'streetlight',
    severity: 'high',
    status: 'acknowledged',
    lat: 13.0349,
    lng: 77.5982,
    addressLabel: 'Central Cafeteria Steps to Amphitheatre',
    zone: 'South Campus',
    upvoteCount: 29,
    duplicateReportsCount: 5,
    daysOld: 4,
  },
  {
    ticketCode: 'CL-2026-0015',
    title: 'Choked stormwater culvert along Hebbal Lake Service Road',
    description: 'Plastic debris blocking culvert mouth at the northeast campus boundary wall.',
    category: 'drainage',
    severity: 'high',
    status: 'open',
    lat: 13.0392,
    lng: 77.5975,
    addressLabel: 'Hebbal Service Road Boundary Culvert',
    zone: 'Hebbal Outer Ring',
    upvoteCount: 16,
    duplicateReportsCount: 2,
    daysOld: 5,
  },
  {
    ticketCode: 'CL-2026-0016',
    title: 'Three-phase distribution board humming loudly at Lecture Hall 2',
    description: 'Audible 50Hz buzz and warm outer cabinet on the ground-floor electrical riser.',
    category: 'electrical',
    severity: 'critical',
    status: 'in_progress',
    lat: 13.0351,
    lng: 77.5964,
    addressLabel: 'Lecture Hall Complex 2 Riser Room',
    zone: 'South Campus',
    upvoteCount: 25,
    duplicateReportsCount: 3,
    daysOld: 2,
  },
  {
    ticketCode: 'CL-2026-0017',
    title: 'Water pipeline leak pooling near Indiranagar Metro Pillar 42',
    description: 'Subsurface joint weeping clean water onto the service lane since morning.',
    category: 'water_outage',
    severity: 'high',
    status: 'open',
    lat: 12.9791,
    lng: 77.6396,
    addressLabel: 'CMH Road near Metro Pillar 42, Indiranagar',
    zone: 'Indiranagar 100ft Rd',
    upvoteCount: 21,
    duplicateReportsCount: 3,
    daysOld: 2,
  },
  {
    ticketCode: 'CL-2026-0018',
    title: 'Damaged speed breaker reflectors on South Campus Bus Loop',
    description: 'Missing cat-eye studs make the speed hump invisible at dusk for incoming shuttle buses.',
    category: 'other',
    severity: 'medium',
    status: 'acknowledged',
    lat: 13.0336,
    lng: 77.5971,
    addressLabel: 'South Campus Shuttle Turnaround',
    zone: 'South Campus',
    upvoteCount: 11,
    duplicateReportsCount: 1,
    daysOld: 6,
  },
  {
    ticketCode: 'CL-2026-0019',
    title: 'Overflowing compost bin behind Hostel Block A Kitchen',
    description: 'Lid hinge broken; organic waste bin needs replacement and perimeter washdown.',
    category: 'waste',
    severity: 'medium',
    status: 'open',
    lat: 13.0361,
    lng: 77.5952,
    addressLabel: 'Hostel Block A Kitchen Service Yard',
    zone: 'Hostel Block A',
    upvoteCount: 13,
    duplicateReportsCount: 2,
    daysOld: 3,
  },
  {
    ticketCode: 'CL-2026-0020',
    title: 'Cracked paving slabs outside Chemistry Block north portico',
    description: 'Tree root uplift has tilted four concrete pavers by 4cm creating a trip hazard.',
    category: 'pothole',
    severity: 'low',
    status: 'open',
    lat: 13.0376,
    lng: 77.5968,
    addressLabel: 'Chemistry Block North Portico',
    zone: 'North Campus',
    upvoteCount: 6,
    duplicateReportsCount: 0,
    daysOld: 7,
  },

  // 12 RESOLVED ISSUES (with realistic MTTR & before/after verification)
  {
    ticketCode: 'CL-2026-0021',
    title: 'Streetlight circuit breaker tripped along North Campus Avenue',
    description: 'Entire row of 8 LED poles stayed off after overnight thunderstorm.',
    category: 'streetlight',
    severity: 'high',
    status: 'resolved',
    lat: 13.0368,
    lng: 77.5979,
    addressLabel: 'North Campus Central Avenue Poles 1-8',
    zone: 'North Campus',
    upvoteCount: 38,
    duplicateReportsCount: 6,
    daysOld: 12,
    resolveAfterHours: 14,
    resolutionNote: 'Replaced moisture-damaged RCCB breaker in feeder pillar #3 and tested full 8-pole lighting load overnight.',
  },
  {
    ticketCode: 'CL-2026-0022',
    title: 'Burst PVC riser pipe flooding Hostel Block A 1st floor corridor',
    description: 'Cold water feed pipe joint sheared off behind bathroom shaft B.',
    category: 'water_outage',
    severity: 'critical',
    status: 'resolved',
    lat: 13.0363,
    lng: 77.5964,
    addressLabel: 'Hostel Block A, 1st Floor Shaft B',
    zone: 'Hostel Block A',
    upvoteCount: 41,
    duplicateReportsCount: 8,
    daysOld: 11,
    resolveAfterHours: 6,
    resolutionNote: 'Isolated main riser valve, fitted heavy-duty Schedule-80 brass union, pressure-tested at 4 bar with zero leaks.',
  },
  {
    ticketCode: 'CL-2026-0023',
    title: 'Pothole cluster at Main Gate exit apron slowing ambulances/vans',
    description: 'Two adjacent depressions filled with loose gravel causing axle jolts.',
    category: 'pothole',
    severity: 'high',
    status: 'resolved',
    lat: 13.0339,
    lng: 77.5958,
    addressLabel: 'Main Gate Exit Apron',
    zone: 'Main Gate',
    upvoteCount: 28,
    duplicateReportsCount: 4,
    daysOld: 10,
    resolveAfterHours: 28,
    resolutionNote: 'Milled damaged 3x2m patch, applied tack coat, and compacted hot-mix bitumen level with existing curb.',
  },
  {
    ticketCode: 'CL-2026-0024',
    title: 'Blocked roadside catch-basin on 100ft Rd near 6th Main',
    description: 'Silt and construction sand jammed the storm drain inlet.',
    category: 'drainage',
    severity: 'medium',
    status: 'resolved',
    lat: 12.9776,
    lng: 77.6413,
    addressLabel: '100ft Rd & 6th Main Catch Basin',
    zone: 'Indiranagar 100ft Rd',
    upvoteCount: 17,
    duplicateReportsCount: 2,
    daysOld: 9,
    resolveAfterHours: 19,
    resolutionNote: 'Jet-rodded outlet pipe, removed 40kg of silt/debris, and installed galvanized leaf-screen mesh.',
  },
  {
    ticketCode: 'CL-2026-0025',
    title: 'Faulty UPS changeover relay in Computer Lab 3',
    description: 'Power flickered for 4 seconds during generator transfer dropping lab workstations.',
    category: 'electrical',
    severity: 'high',
    status: 'resolved',
    lat: 13.0365,
    lng: 77.5988,
    addressLabel: 'Academic Block North, Computer Lab 3',
    zone: 'North Campus',
    upvoteCount: 23,
    duplicateReportsCount: 3,
    daysOld: 9,
    resolveAfterHours: 9,
    resolutionNote: 'Replaced worn static transfer contactor and verified seamless 0ms UPS battery holdover under simulated grid cut.',
  },
  {
    ticketCode: 'CL-2026-0026',
    title: 'Hostel Block B solar water heater mixing valve stuck cold',
    description: 'Wing C showers delivered only ambient water despite sunny afternoon.',
    category: 'hostel_maintenance',
    severity: 'medium',
    status: 'resolved',
    lat: 13.0356,
    lng: 77.5968,
    addressLabel: 'Hostel Block B Terrace Solar Manifold',
    zone: 'Hostel Block B',
    upvoteCount: 26,
    duplicateReportsCount: 5,
    daysOld: 8,
    resolveAfterHours: 16,
    resolutionNote: 'Descaled thermostatic mixing cartridge and bled air-lock from Wing C hot-water return loop.',
  },
  {
    ticketCode: 'CL-2026-0027',
    title: 'Missed dry-waste collection at South Campus Biotech Quad',
    description: 'Sorting bins full for two consecutive days after symposium event.',
    category: 'waste',
    severity: 'medium',
    status: 'resolved',
    lat: 13.0345,
    lng: 77.5977,
    addressLabel: 'Biotech Quad Recycling Station',
    zone: 'South Campus',
    upvoteCount: 15,
    duplicateReportsCount: 1,
    daysOld: 7,
    resolveAfterHours: 11,
    resolutionNote: 'Cleared all 4 segregated bins, dispatched extra haulage trip to MRF, and sanitized pad.',
  },
  {
    ticketCode: 'CL-2026-0028',
    title: 'LED floodlight out at Outdoor Basketball Court West',
    description: 'North-west mast luminaire failed making evening practice unsafe.',
    category: 'streetlight',
    severity: 'medium',
    status: 'resolved',
    lat: 13.0384,
    lng: 77.5966,
    addressLabel: 'Sports Complex Basketball Court Mast #2',
    zone: 'North Campus',
    upvoteCount: 20,
    duplicateReportsCount: 3,
    daysOld: 7,
    resolveAfterHours: 22,
    resolutionNote: 'Hoisted boom lift, swapped burned-out 150W LED driver module, and sealed IP66 junction box.',
  },
  {
    ticketCode: 'CL-2026-0029',
    title: 'Broken wooden handrail on Auditorium external fire stairs',
    description: 'Mid-landing rail bracket sheared away from masonry wall.',
    category: 'other',
    severity: 'high',
    status: 'resolved',
    lat: 13.0347,
    lng: 77.5969,
    addressLabel: 'Central Auditorium East Fire Staircase',
    zone: 'South Campus',
    upvoteCount: 18,
    duplicateReportsCount: 2,
    daysOld: 6,
    resolveAfterHours: 18,
    resolutionNote: 'Installed heavy-gauge galvanized steel anchor brackets with M10 chemical fasteners and load-tested rail.',
  },
  {
    ticketCode: 'CL-2026-0030',
    title: 'Hebbal Service Road pedestrian zebra crossing faded completely',
    description: 'Vehicles failing to yield at the campus north crosswalk.',
    category: 'pothole',
    severity: 'medium',
    status: 'resolved',
    lat: 13.0389,
    lng: 77.5969,
    addressLabel: 'Hebbal Service Road North Crosswalk',
    zone: 'Hebbal Outer Ring',
    upvoteCount: 22,
    duplicateReportsCount: 3,
    daysOld: 5,
    resolveAfterHours: 34,
    resolutionNote: 'Repainted high-reflectivity thermoplastic zebra bars and installed solar warning blinker sign.',
  },
  {
    ticketCode: 'CL-2026-0031',
    title: 'Hostel Block B ground floor study room ceiling fan wobble',
    description: 'Bearing noise and dangerous oscillation on Fan #3 above group table.',
    category: 'hostel_maintenance',
    severity: 'low',
    status: 'resolved',
    lat: 13.0359,
    lng: 77.5973,
    addressLabel: 'Hostel Block B Ground Study Hall',
    zone: 'Hostel Block B',
    upvoteCount: 8,
    duplicateReportsCount: 0,
    daysOld: 4,
    resolveAfterHours: 8,
    resolutionNote: 'Replaced downrod rubber bush and ball bearings; balanced blades and verified silent operation.',
  },
  {
    ticketCode: 'CL-2026-0032',
    title: 'Choked pantry sink trap at Faculty Lounge Block C',
    description: 'Drainage backing up into stainless basin during lunch hours.',
    category: 'drainage',
    severity: 'low',
    status: 'resolved',
    lat: 13.0353,
    lng: 77.5987,
    addressLabel: 'Academic Block C Ground Floor Pantry',
    zone: 'South Campus',
    upvoteCount: 5,
    duplicateReportsCount: 0,
    daysOld: 3,
    resolveAfterHours: 5,
    resolutionNote: 'Cleared grease buildup from P-trap, fitted mesh strainer basket, and flushed line with enzymatic cleaner.',
  },

  // 3 REJECTED ISSUES (for complete status coverage)
  {
    ticketCode: 'CL-2026-0033',
    title: 'Request to relocate vending machine inside Main Gate booth',
    description: 'Suggesting moving beverage machine 10 meters closer to shuttle stop.',
    category: 'other',
    severity: 'low',
    status: 'rejected',
    lat: 13.0343,
    lng: 77.5952,
    addressLabel: 'Main Gate Guard Pavilion',
    zone: 'Main Gate',
    upvoteCount: 3,
    duplicateReportsCount: 0,
    daysOld: 8,
    rejectionNote: 'Closed as out-of-scope enhancement: security pavilion has no 16A weatherproof power drop or shelter clearance.',
  },
  {
    ticketCode: 'CL-2026-0034',
    title: 'Scheduled telecom fiber trenching marked as road damage',
    description: 'Saw road cutting barrier near Indiranagar 100ft Rd 14th Main.',
    category: 'pothole',
    severity: 'low',
    status: 'rejected',
    lat: 12.9796,
    lng: 77.6411,
    addressLabel: '100ft Road & 14th Main Corner',
    zone: 'Indiranagar 100ft Rd',
    upvoteCount: 4,
    duplicateReportsCount: 0,
    daysOld: 5,
    rejectionNote: 'Verified active BBMP utility permit #4491; contractor restoration scheduled under active work order.',
  },
  {
    ticketCode: 'CL-2026-0035',
    title: 'Temporary power cut during planned transformer maintenance',
    description: 'Power off in Hostel Block A for 20 minutes on Sunday morning.',
    category: 'electrical',
    severity: 'medium',
    status: 'rejected',
    lat: 13.0362,
    lng: 77.5957,
    addressLabel: 'Hostel Block A Substation',
    zone: 'Hostel Block A',
    upvoteCount: 2,
    duplicateReportsCount: 0,
    daysOld: 6,
    rejectionNote: 'Planned BESCOM transformer oil filtration window announced via campus bulletin; supply already restored.',
  },
];

async function seed() {
  const isReset = process.argv.includes('--reset');

  await connectDB();

  const existingCount = await Issue.countDocuments();
  if (existingCount > 0 && !isReset) {
    console.log(`[Seed] Database already contains ${existingCount} issues. Run with --reset to wipe and reseed.`);
    await disconnectDB();
    return;
  }

  if (isReset) {
    console.log('[Seed] --reset flag detected: clearing existing Users, Issues, and Comments...');
    await Promise.all([Comment.deleteMany({}), Issue.deleteMany({}), User.deleteMany({})]);
  }

  // Create Demo Users
  const demoPasswordHash = await bcrypt.hash('Demo@1234', 10);
  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);

  const [reporter1, reporter2, admin] = await User.insertMany([
    {
      name: 'Aarav Nair',
      email: 'reporter@civicledger.demo',
      passwordHash: demoPasswordHash,
      role: 'reporter',
      department: 'general',
      reputationScore: 68,
    },
    {
      name: 'Diya Kulkarni',
      email: 'student2@civicledger.demo',
      passwordHash: demoPasswordHash,
      role: 'reporter',
      department: 'general',
      reputationScore: 44,
    },
    {
      name: 'Vikram Rao (Chief Engineer)',
      email: 'admin@civicledger.demo',
      passwordHash: adminPasswordHash,
      role: 'admin',
      department: 'campus_infra',
      reputationScore: 150,
    },
  ]);

  console.log('[Seed] Created 3 demo accounts (reporter, student2, admin).');

  const issueDocs = RAW_ISSUES.map((item, idx) => {
    const createdAt = daysAgo(item.daysOld, (idx % 6) + 1);
    const photos = PHOTO_BANK[item.category] || PHOTO_BANK.other;
    const reporter = idx % 2 === 0 ? reporter1 : reporter2;
    const secondarySupporter = idx % 2 === 0 ? reporter2 : reporter1;

    const upvoters = [reporter._id];
    if (item.upvoteCount > 5) upvoters.push(secondarySupporter._id);

    const statusHistory = [
      {
        status: 'open',
        changedBy: reporter._id,
        note: 'Issue reported via CivicLedger geo-pin',
        proofPhotoUrl: photos.before,
        timestamp: createdAt,
      },
    ];

    let resolvedAt = null;
    let afterPhoto = { url: '', publicId: '', uploadedAt: null, uploadedBy: null };
    let assignedTo = null;

    if (['acknowledged', 'in_progress', 'resolved'].includes(item.status)) {
      const ackTime = new Date(createdAt.getTime() + 2 * 3600000);
      assignedTo = admin._id;
      statusHistory.push({
        status: 'acknowledged',
        changedBy: admin._id,
        note: 'Triaged and assigned to Campus Infrastructure field crew.',
        proofPhotoUrl: '',
        timestamp: ackTime,
      });
    }

    if (['in_progress', 'resolved'].includes(item.status)) {
      const progTime = new Date(createdAt.getTime() + 4 * 3600000);
      statusHistory.push({
        status: 'in_progress',
        changedBy: admin._id,
        note: 'Field technician dispatched with replacement materials.',
        proofPhotoUrl: '',
        timestamp: progTime,
      });
    }

    if (item.status === 'resolved') {
      resolvedAt = new Date(createdAt.getTime() + (item.resolveAfterHours || 16) * 3600000);
      afterPhoto = {
        url: photos.after,
        publicId: '',
        uploadedAt: resolvedAt,
        uploadedBy: admin._id,
      };
      statusHistory.push({
        status: 'resolved',
        changedBy: admin._id,
        note: item.resolutionNote,
        proofPhotoUrl: photos.after,
        timestamp: resolvedAt,
      });
    }

    if (item.status === 'rejected') {
      const rejTime = new Date(createdAt.getTime() + 5 * 3600000);
      assignedTo = admin._id;
      statusHistory.push({
        status: 'rejected',
        changedBy: admin._id,
        note: item.rejectionNote,
        proofPhotoUrl: '',
        timestamp: rejTime,
      });
    }

    return {
      ticketCode: item.ticketCode,
      title: item.title,
      description: item.description,
      category: item.category,
      severity: item.severity,
      status: item.status,
      location: {
        type: 'Point',
        coordinates: [item.lng, item.lat], // STRICTLY [longitude, latitude]
      },
      addressLabel: item.addressLabel,
      zone: item.zone,
      beforePhoto: {
        url: photos.before,
        publicId: '',
        uploadedAt: createdAt,
      },
      afterPhoto,
      reporter: reporter._id,
      assignedTo,
      upvoters,
      upvoteCount: item.upvoteCount,
      duplicateReportsCount: item.duplicateReportsCount,
      bypassedDuplicateWarning: false,
      statusHistory,
      resolvedAt,
      createdAt,
      updatedAt: resolvedAt || createdAt,
    };
  });

  const insertedIssues = await Issue.insertMany(issueDocs);
  console.log(`[Seed] Inserted ${insertedIssues.length} realistic civic/campus issues.`);

  // Add realistic discussion & official admin comments on key tickets
  const commentsPayload = [
    {
      issueId: insertedIssues[0]._id,
      author: reporter2._id,
      authorRole: 'reporter',
      body: 'Confirmed this is still completely dark at 9:15 PM today. Upvoted via nearby deduplication check instead of filing a second ticket.',
      isOfficialUpdate: false,
    },
    {
      issueId: insertedIssues[0]._id,
      author: admin._id,
      authorRole: 'admin',
      body: 'Electrical team has queued pole #14 luminaire replacement on tomorrow morning’s bucket-truck run.',
      isOfficialUpdate: true,
    },
    {
      issueId: insertedIssues[1]._id,
      author: admin._id,
      authorRole: 'admin',
      body: 'Barricade tape placed around the feeder box. New IP65 steel door ordered and being welded in place.',
      isOfficialUpdate: true,
    },
    {
      issueId: insertedIssues[3]._id,
      author: reporter1._id,
      authorRole: 'reporter',
      body: 'Waterlogging from last night made this pothole hard to spot for scooters turning onto 100ft Rd.',
      isOfficialUpdate: false,
    },
    {
      issueId: insertedIssues[20]._id,
      author: admin._id,
      authorRole: 'admin',
      body: 'Resolution photo uploaded. All 8 LED luminaires verified drawing nominal 3.2A.',
      isOfficialUpdate: true,
    },
    {
      issueId: insertedIssues[21]._id,
      author: reporter2._id,
      authorRole: 'reporter',
      body: 'Thank you! Water pressure on Block A 1st floor is back to normal.',
      isOfficialUpdate: false,
    },
  ];

  await Comment.insertMany(commentsPayload);
  console.log(`[Seed] Inserted ${commentsPayload.length} comments.`);
  console.log('[Seed] Done! Test 50m deduplication at: lat=13.03580, lng=77.59700 (Hostel Block B) or lat=12.97840, lng=77.64080 (Indiranagar 100ft Rd).');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('[Seed] Failed:', err);
  await disconnectDB();
  process.exit(1);
});
