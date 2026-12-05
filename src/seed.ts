import type { AppState, Conversation, Post, Student, UserData } from './types'

export const SCHEMA_VERSION = 7

export const GOOD_CATEGORIES = [
  'Furniture', 'Electronics', 'Books & supplies', 'Clothing', 'Kitchen', 'Dorm decor', 'Sports & outdoors', 'Other',
]
export const SERVICE_CATEGORIES = [
  'Beauty', 'Tutoring', 'Photo & video', 'Food', 'Fitness', 'Music', 'Tech help', 'Rides & errands', 'Other',
]
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'Well-loved'] as const
export const PICKUP_AREAS = [
  'Central Grounds', 'North Grounds', 'The Corner', 'Lambeth', 'Rugby Road', 'JPA / Hospital', 'Off Grounds',
]
export const COMMON_TRADE_OPTIONS = [
  'Meal swipe', 'Coffee', 'Snacks', 'Textbooks', 'Desk lamp', 'Desk chair', 'Mini fridge',
  'Brow threading', 'Haircut', 'Tutoring', 'Photos', 'Ride to the airport', 'Laundry pods',
]

const now = new Date('2026-12-05T10:00:00')
const daysAgo = (d: number) => new Date(now.getTime() - d * 864e5).toISOString()
const minsAgo = (m: number) => new Date(now.getTime() - m * 6e4).toISOString()
const dateIn = (d: number) => new Date(now.getTime() + d * 864e5).toISOString().slice(0, 10)

export const students: Student[] = [
  {
    id: 'amber', name: 'Amber S.', campus: "UVA '28", homeArea: 'Central Grounds', bio: 'Nails and campus swaps. I do gel sets in my dorm and I am always hunting for dorm furniture.',
    instagram: 'amber.nails', avatar: '💅', color: '#f5c9d6', successfulTrades: 10, ratingSum: 45, ratingCount: 10,
  },
  {
    id: 'max', name: 'Max R.', campus: "UVA '27", homeArea: 'North Grounds', bio: 'Engineering student. I fix bikes, build desks, and will trade almost anything for a meal swipe.',
    avatar: '🛠️', color: '#cfe0f7', successfulTrades: 6, ratingSum: 28.8, ratingCount: 6,
  },
  {
    id: 'priya', name: 'Priya N.', campus: "UVA '26", homeArea: 'JPA / Hospital', bio: 'Pre-med. Calculus and chem tutoring in exchange for anything caffeinated.',
    instagram: 'priya.studies', avatar: '📘', color: '#d8ecd6', successfulTrades: 12, ratingSum: 58.8, ratingCount: 12,
  },
  {
    id: 'leo', name: 'Leo M.', campus: "UVA '28", homeArea: 'The Corner', bio: 'Photo and film. Grad photos, portraits, club events.',
    instagram: 'leo.shoots', avatar: '📷', color: '#f7e2c0', successfulTrades: 4, ratingSum: 16.8, ratingCount: 4,
  },
  {
    id: 'jordan', name: 'Jordan K.', campus: "UVA '29", homeArea: 'Central Grounds', bio: 'First year, trying to furnish a very empty dorm room.',
    avatar: '🧃', color: '#e3d7f5', successfulTrades: 2, ratingSum: 10, ratingCount: 2,
  },
  {
    id: 'nina', name: 'Nina T.', campus: "UVA '27", homeArea: 'Rugby Road', bio: 'Studio art major. I bake, I letter, I need a bike.',
    instagram: 'nina.bakes', avatar: '🎨', color: '#f9d9d0', successfulTrades: 7, ratingSum: 32.9, ratingCount: 7,
  },
]

export const posts: Post[] = [
  // ---------- Amber ----------
  {
    id: 'p-lamp', kind: 'listing', type: 'good', ownerId: 'amber', title: 'Desk lamp',
    description: 'Warm LED desk lamp with three brightness levels and a USB port in the base. Barely used, I got a second one as a gift.',
    category: 'Dorm decor', images: ['💡'], createdAt: daysAgo(3), condition: 'Like new', pickupArea: 'Central Grounds',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Meal swipe', 'Coffee'], openToOther: true, status: 'live',
  },
  {
    id: 'p-gel', kind: 'listing', type: 'service', ownerId: 'amber', title: 'Gel manicures',
    description: 'Professional gel manicures in my dorm. Long-lasting, clean, and customized colors and designs. Takes about an hour, I have over 40 colors.',
    category: 'Beauty', images: ['💅'], createdAt: daysAgo(9), frequency: 'recurring', acceptKind: 'both',
    social: 'amber.nails', tradeOptions: ['Meal swipe', 'Brow threading'], openToOther: true, status: 'live',
  },
  {
    id: 'p-bike', kind: 'listing', type: 'good', ownerId: 'amber', title: 'Bike',
    description: 'Blue commuter bike, 26 inch frame. Rides great, new brake pads this fall.',
    category: 'Sports & outdoors', images: ['🚲'], createdAt: daysAgo(40), condition: 'Good', pickupArea: 'Lambeth',
    frequency: 'one-time', acceptKind: 'goods', tradeOptions: ['Desk chair', 'Mini fridge'], openToOther: false, status: 'traded',
  },
  {
    id: 'p-gradphotos-amber', kind: 'listing', type: 'service', ownerId: 'amber', title: 'Graduation photos',
    description: 'I helped a friend shoot grad photos last spring. Ended the listing after the season.',
    category: 'Photo & video', images: ['📸'], createdAt: daysAgo(120), frequency: 'one-time', acceptKind: 'both',
    tradeOptions: ['Coffee'], openToOther: true, status: 'ended',
  },
  {
    id: 'r-chair-amber', kind: 'request', type: 'good', ownerId: 'amber', title: 'Looking for a desk chair',
    description: 'Any sturdy chair works. Mine broke and I am sitting on a storage bin.',
    category: 'Furniture', images: ['🪑'], createdAt: daysAgo(1), tradeOptions: ['Desk lamp', 'Gel manicure'],
    openToOther: true, status: 'open', neededBy: dateIn(7),
  },

  // ---------- Max ----------
  {
    id: 'p-chair', kind: 'listing', type: 'good', ownerId: 'max', title: 'Desk chair',
    description: 'Black mesh rolling chair, adjustable height, one small scuff on the back. Sturdy and comfortable for long study nights.',
    category: 'Furniture', images: ['🪑'], createdAt: daysAgo(2), condition: 'Good', pickupArea: 'North Grounds',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Desk lamp', 'Gel manicure', 'Coffee'], openToOther: true, status: 'live',
  },
  {
    id: 'p-bikefix', kind: 'listing', type: 'service', ownerId: 'max', title: 'Bike tune-ups',
    description: 'Brake adjustment, chain cleaning, flat repair, derailleur tuning. I have my own stand and tools.',
    category: 'Tech help', images: ['🔧'], createdAt: daysAgo(14), frequency: 'recurring', acceptKind: 'both',
    tradeOptions: ['Meal swipe', 'Snacks', 'Tutoring'], openToOther: true, status: 'live',
  },
  {
    id: 'p-headphones', kind: 'listing', type: 'good', ownerId: 'max', title: 'Over-ear headphones',
    description: 'Noise cancelling, case and cable included. Upgraded so these are looking for a new desk.',
    category: 'Electronics', images: ['🎧'], createdAt: daysAgo(5), condition: 'Like new', pickupArea: 'North Grounds',
    frequency: 'one-time', acceptKind: 'goods', tradeOptions: ['Meal swipe', 'Desk lamp'], openToOther: false, status: 'live',
  },

  // ---------- Priya ----------
  {
    id: 'p-calc', kind: 'listing', type: 'service', ownerId: 'priya', title: 'Calculus tutoring',
    description: 'MATH 1210/1220 and 1310. I tutored for the math department last year. One hour sessions in Clemons.',
    category: 'Tutoring', images: ['➗'], createdAt: daysAgo(6), frequency: 'one-time', acceptKind: 'both',
    social: 'priya.studies', tradeOptions: ['Coffee', 'Spanish practice'], openToOther: true, status: 'live',
  },
  {
    id: 'p-textbooks', kind: 'listing', type: 'good', ownerId: 'priya', title: 'Organic chemistry textbooks',
    description: 'Klein Organic Chemistry 4th edition plus the solutions manual. Some highlighting in the first six chapters.',
    category: 'Books & supplies', images: ['📚'], createdAt: daysAgo(8), condition: 'Good', pickupArea: 'JPA / Hospital',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Coffee', 'Snacks'], openToOther: true, status: 'live',
  },
  {
    id: 'r-ride-priya', kind: 'request', type: 'service', ownerId: 'priya', title: 'Need a ride to the airport',
    description: 'Flying out for winter break, early morning. Happy to cover gas and throw in tutoring.',
    category: 'Rides & errands', images: ['✈️'], createdAt: daysAgo(2), tradeOptions: ['Tutoring', 'Coffee'],
    openToOther: true, status: 'open', neededBy: dateIn(13),
  },

  // ---------- Leo ----------
  {
    id: 'p-gradphotos', kind: 'listing', type: 'service', ownerId: 'leo', title: 'Grad photo session',
    description: 'One hour session around the Rotunda and the Lawn, 25 edited photos delivered in a week.',
    category: 'Photo & video', images: ['📸'], createdAt: daysAgo(4), frequency: 'one-time', acceptKind: 'both',
    social: 'leo.shoots', tradeOptions: ['Haircut', 'Meal swipe', 'Gel manicure'], openToOther: true, status: 'live',
  },
  {
    id: 'p-backpack', kind: 'listing', type: 'good', ownerId: 'leo', title: 'Camera backpack',
    description: 'Padded insert, fits a body and two lenses, laptop sleeve. Water resistant.',
    category: 'Clothing', images: ['🎒'], createdAt: daysAgo(7), condition: 'Good', pickupArea: 'The Corner',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Snacks', 'Coffee'], openToOther: true, status: 'live',
  },
  {
    id: 'r-tripod-leo', kind: 'request', type: 'good', ownerId: 'leo', title: 'Looking for a tripod',
    description: 'Anything that holds a mirrorless body steady. Shooting a club event soon.',
    category: 'Electronics', images: ['🎥'], createdAt: daysAgo(3), tradeOptions: ['Photos', 'Coffee'],
    openToOther: true, status: 'open', neededBy: dateIn(3),
  },

  // ---------- Jordan ----------
  {
    id: 'p-fridge', kind: 'listing', type: 'good', ownerId: 'jordan', title: 'Mini fridge',
    description: 'Compact 1.7 cu ft fridge with a tiny freezer shelf. Clean, works perfectly, I ended up with two.',
    category: 'Kitchen', images: ['🧊'], createdAt: daysAgo(1), condition: 'Good', pickupArea: 'Central Grounds',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Desk lamp', 'Textbooks', 'Tutoring'], openToOther: true, status: 'live',
  },
  {
    id: 'r-bike-jordan', kind: 'request', type: 'good', ownerId: 'jordan', title: 'Looking for a bike',
    description: 'Anything rideable. I will take a project bike if it has a frame and two wheels.',
    category: 'Sports & outdoors', images: ['🚲'], createdAt: daysAgo(5), tradeOptions: ['Textbooks', 'Mini fridge'],
    openToOther: true, status: 'open', neededBy: null,
  },
  {
    id: 'r-haircut-jordan', kind: 'request', type: 'service', ownerId: 'jordan', title: 'Need a haircut before formal',
    description: 'Simple trim, nothing fancy. Formal is at the end of the week.',
    category: 'Beauty', images: ['✂️'], createdAt: daysAgo(1), tradeOptions: ['Snacks', 'Laundry pods'],
    openToOther: true, status: 'open', neededBy: dateIn(4),
  },

  // ---------- Nina ----------
  {
    id: 'p-cake', kind: 'listing', type: 'service', ownerId: 'nina', title: 'Custom birthday cakes',
    description: 'Two layer cakes with hand lettered messages. Give me three days notice and a flavor.',
    category: 'Food', images: ['🎂'], createdAt: daysAgo(10), frequency: 'recurring', acceptKind: 'both',
    social: 'nina.bakes', tradeOptions: ['Gel manicure', 'Photos', 'Ride to the airport'], openToOther: true, status: 'live',
  },
  {
    id: 'p-posters', kind: 'listing', type: 'good', ownerId: 'nina', title: 'Hand-painted dorm posters',
    description: 'Three 18x24 acrylic posters, abstract shapes in warm colors. Taking up wall space I no longer have.',
    category: 'Dorm decor', images: ['🖼️'], createdAt: daysAgo(12), condition: 'New', pickupArea: 'Rugby Road',
    frequency: 'recurring', acceptKind: 'both', tradeOptions: ['Coffee', 'Snacks'], openToOther: true, status: 'live',
  },
  {
    id: 'r-easel-nina', kind: 'request', type: 'good', ownerId: 'nina', title: 'Looking for a standing easel',
    description: 'Wooden or aluminum, anything that holds a 24 inch canvas.',
    category: 'Other', images: ['🖌️'], createdAt: daysAgo(6), tradeOptions: ['Custom cake', 'Posters'],
    openToOther: true, status: 'open', neededBy: dateIn(20),
  },
  {
    id: 'r-brow-nina', kind: 'request', type: 'service', ownerId: 'nina', title: 'Looking for brow threading',
    description: 'Someone who threads and is not booked three weeks out. Happy to trade baked goods.',
    category: 'Beauty', images: ['👁️'], createdAt: daysAgo(4), tradeOptions: ['Custom cake', 'Posters'],
    openToOther: true, status: 'open', neededBy: dateIn(10),
  },
]

export const conversations: Conversation[] = [
  // Negotiating with a pending trade proposal, Amber <-> Max
  {
    id: 'c-max', postId: 'p-lamp', participants: ['amber', 'max'], createdAt: daysAgo(1),
    readAt: { amber: daysAgo(1), max: minsAgo(2) },
    messages: [
      { id: 'm1', senderId: 'max', text: 'Hey! Is the desk lamp still available?', at: minsAgo(180) },
      { id: 'm2', senderId: 'amber', text: 'It is! I am open to a meal swipe or coffee for it.', at: minsAgo(140) },
      { id: 'm3', senderId: 'max', text: 'I actually have a desk chair I am trying to move. Could you do the chair instead?', at: minsAgo(2) },
    ],
    trade: {
      offers: {
        amber: [{ id: 't1', label: 'Desk lamp', postId: 'p-lamp', detail: 'Listing · One-time' }],
        max: [{ id: 't2', label: 'Desk chair', postId: 'p-chair', detail: 'Listing · One-time' }],
      },
      proposal: null, history: [], meetup: null, status: 'negotiating', completedBy: [], ratings: [],
    },
  },
  // Confirmed upcoming, Amber <-> Priya
  {
    id: 'c-priya', postId: 'p-gel', participants: ['amber', 'priya'], createdAt: daysAgo(3),
    readAt: { amber: minsAgo(50), priya: minsAgo(55) },
    messages: [
      { id: 'm1', senderId: 'priya', text: 'Would you trade a gel set for calc tutoring? I am free most evenings.', at: daysAgo(3) },
      { id: 'm2', senderId: 'amber', text: 'Yes! I have a midterm in 1310 so that is perfect.', at: daysAgo(2) },
      { id: 'm3', senderId: 'system', text: 'Priya N. proposed a trade.', at: daysAgo(2) },
      { id: 'm4', senderId: 'system', text: 'Amber S. accepted the trade.', at: daysAgo(2) },
      { id: 'm5', senderId: 'priya', text: 'Sounds good! What do you think about meeting at the Student Union?', at: minsAgo(60) },
      { id: 'm6', senderId: 'system', text: 'Meetup confirmed: Student Union Main Entrance, Fri, Dec 11 at 5:00 PM.', at: minsAgo(55) },
    ],
    trade: {
      offers: {
        amber: [{ id: 't1', label: 'Gel manicures', postId: 'p-gel', detail: 'Listing · Recurring' }],
        priya: [{ id: 't2', label: 'Calculus tutoring', postId: 'p-calc', detail: 'Listing · One-time' }],
      },
      proposal: {
        id: 'pr1', by: 'priya', at: daysAgo(2), status: 'accepted',
        offers: {
          amber: [{ id: 't1', label: 'Gel manicures', postId: 'p-gel', detail: 'Listing · Recurring' }],
          priya: [{ id: 't2', label: 'Calculus tutoring', postId: 'p-calc', detail: 'Listing · One-time' }],
        },
      },
      history: [], meetup: { location: 'Student Union Main Entrance', date: dateIn(6), time: '17:00', proposedBy: 'priya', confirmedBy: ['priya', 'amber'] },
      status: 'confirmed', completedBy: [], ratings: [],
    },
  },
  // Chat only, Amber <-> Leo
  {
    id: 'c-leo', postId: 'p-backpack', participants: ['amber', 'leo'], createdAt: daysAgo(1),
    readAt: { amber: daysAgo(1), leo: minsAgo(180) },
    messages: [
      { id: 'm1', senderId: 'amber', text: 'Is the camera backpack still around?', at: minsAgo(260) },
      { id: 'm2', senderId: 'leo', text: 'Yep! Can you add the chargers too? I saw them in your listing photos', at: minsAgo(180) },
    ],
    trade: { offers: { amber: [], leo: [] }, proposal: null, history: [], meetup: null, status: 'negotiating', completedBy: [], ratings: [] },
  },
  // Completed trade for history, Amber <-> Jordan (the bike)
  {
    id: 'c-jordan', postId: 'p-bike', participants: ['amber', 'jordan'], createdAt: daysAgo(45),
    readAt: { amber: daysAgo(30), jordan: daysAgo(30) },
    messages: [
      { id: 'm1', senderId: 'jordan', text: 'I have a mini fridge if you still want to move the bike.', at: daysAgo(45) },
      { id: 'm2', senderId: 'system', text: 'Jordan K. proposed a trade.', at: daysAgo(44) },
      { id: 'm3', senderId: 'system', text: 'Amber S. accepted the trade.', at: daysAgo(44) },
      { id: 'm4', senderId: 'system', text: 'Meetup confirmed: Lambeth Field lot, Oct 24 at 2:00 PM.', at: daysAgo(43) },
      { id: 'm5', senderId: 'system', text: 'Trade completed.', at: daysAgo(42) },
    ],
    trade: {
      offers: {
        amber: [{ id: 't1', label: 'Bike', postId: 'p-bike', detail: 'Listing · One-time' }],
        jordan: [{ id: 't2', label: 'Mini fridge', detail: 'Custom offer' }],
      },
      proposal: {
        id: 'pr1', by: 'jordan', at: daysAgo(44), status: 'accepted',
        offers: {
          amber: [{ id: 't1', label: 'Bike', postId: 'p-bike', detail: 'Listing · One-time' }],
          jordan: [{ id: 't2', label: 'Mini fridge', detail: 'Custom offer' }],
        },
      },
      history: [],
      meetup: { location: 'Lambeth Field lot', date: '2026-10-24', time: '14:00', proposedBy: 'amber', confirmedBy: ['amber', 'jordan'] },
      status: 'completed', completedBy: ['amber', 'jordan'], completedAt: daysAgo(42),
      ratings: [
        { by: 'jordan', of: 'amber', stars: 5, text: 'Bike was exactly as described. Easy swap!', at: daysAgo(42) },
        { by: 'amber', of: 'jordan', stars: 5, text: 'Showed up on time with the fridge, thank you!', at: daysAgo(42) },
      ],
    },
  },
]

const emptyUser = (): UserData => ({ saved: [], groups: [], wishlists: [] })

export const userData: Record<string, UserData> = {
  amber: {
    groups: [
      { id: 'g-dorm', name: 'Dorm essentials' },
      { id: 'g-services', name: 'Campus services' },
    ],
    saved: [
      { postId: 'p-chair', groupId: 'g-dorm', savedAt: daysAgo(2) },
      { postId: 'p-fridge', groupId: 'g-dorm', savedAt: daysAgo(1) },
      { postId: 'p-calc', groupId: 'g-services', savedAt: daysAgo(4) },
      { postId: 'p-cake', groupId: 'g-services', savedAt: daysAgo(5) },
      { postId: 'r-bike-jordan', groupId: null, savedAt: daysAgo(3) },
    ],
    wishlists: [
      {
        id: 'w-room', name: 'Dorm glow-up',
        items: [
          { id: 'wi1', text: 'Standing mirror', note: 'Full length, any frame', done: false },
          { id: 'wi2', text: 'String lights', done: false },
          { id: 'wi3', text: 'Desk chair', note: 'Mesh back if possible', done: false },
        ],
      },
      {
        id: 'w-spring', name: 'Spring semester',
        items: [
          { id: 'wi4', text: 'CHEM 1410 textbook', done: false },
          { id: 'wi5', text: 'Tennis racket', done: true },
        ],
      },
    ],
  },
  max: {
    groups: [{ id: 'g-max-1', name: 'Dorm upgrades' }],
    saved: [
      { postId: 'p-lamp', groupId: 'g-max-1', savedAt: daysAgo(1) },
      { postId: 'r-brow-nina', groupId: null, savedAt: daysAgo(2) },
    ],
    wishlists: [{ id: 'w-max', name: 'Shop list', items: [{ id: 'wi6', text: 'Bike repair stand', done: false }] }],
  },
  priya: emptyUser(),
  leo: emptyUser(),
  jordan: emptyUser(),
  nina: emptyUser(),
}

export function seedState(): AppState {
  return {
    version: SCHEMA_VERSION,
    currentUserId: 'amber',
    students: JSON.parse(JSON.stringify(students)),
    posts: JSON.parse(JSON.stringify(posts)),
    conversations: JSON.parse(JSON.stringify(conversations)),
    userData: JSON.parse(JSON.stringify(userData)),
  }
}
