import { settleTradePosts } from './settle'
import type { AppState, Conversation, Post, Student, UserData } from './types'

export const SCHEMA_VERSION = 23

export const GOOD_CATEGORIES = [
  'Furniture', 'Electronics', 'Books & supplies', 'Clothing', 'Kitchen', 'Dorm decor', 'Sports & outdoors', 'Other',
]
export const SERVICE_CATEGORIES = [
  'Beauty', 'Tutoring', 'Photo & video', 'Food', 'Fitness', 'Music', 'Tech help', 'Rides & errands', 'Other',
]
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'Well-loved'] as const
export const CONDITION_DESCRIPTIONS: Record<(typeof CONDITIONS)[number], string> = {
  New: 'Unused, with no signs of wear.',
  'Like new': 'Used very little; looks and works almost like new.',
  Good: 'Works as expected, with minor signs of use.',
  Fair: 'Works, but has visible wear or a cosmetic issue. Describe it clearly.',
  'Well-loved': 'Heavily used but still usable. Mention any flaws or repairs needed.',
}
export const COMMON_TRADE_OPTIONS = [
  'Electric kettle', 'Textbooks', 'Desk lamp', 'Desk chair', 'Mini fridge', 'Brow threading',
  'Haircut', 'Tutoring', 'Photos', 'Ride to the airport', 'Laundry pods',
]

const now = new Date('2026-12-05T10:00:00')
const daysAgo = (d: number) => new Date(now.getTime() - d * 864e5).toISOString()
const minsAgo = (m: number) => new Date(now.getTime() - m * 6e4).toISOString()
const dateIn = (d: number) => new Date(now.getTime() + d * 864e5).toISOString().slice(0, 10)

export const students: Student[] = [
  {
    id: 'amber', name: 'Amber S.', verified: false, classYear: '2028', major: 'Undeclared',
    bio: 'Nails and campus swaps. I do gel sets in my dorm and I am always hunting for dorm furniture.',
    instagram: 'amber.nails', avatar: '', color: '#f5c9d6', successfulTrades: 10, ratingSum: 45, ratingCount: 10,
  },
  {
    id: 'max', name: 'Max R.', verified: false, classYear: '2027', major: 'Engineering',
    bio: 'Engineering student. I fix bikes, build desks, and trade for useful study gear.',
    avatar: '', color: '#cfe0f7', successfulTrades: 6, ratingSum: 28.8, ratingCount: 6,
  },
  {
    id: 'priya', name: 'Priya N.', verified: false, classYear: '2026', major: 'Biology',
    bio: 'Pre-med. Calculus and chemistry tutoring, and always open to a useful swap.',
    instagram: 'priya.studies', avatar: '', color: '#d8ecd6', successfulTrades: 12, ratingSum: 58.8, ratingCount: 12,
  },
  {
    id: 'leo', name: 'Leo M.', verified: false, classYear: '2028', major: 'Film Studies',
    bio: 'Photo and film. Grad photos, portraits, club events.',
    instagram: 'leo.shoots', avatar: '', color: '#f7e2c0', successfulTrades: 4, ratingSum: 16.8, ratingCount: 4,
  },
  {
    id: 'jordan', name: 'Jordan K.', verified: false, classYear: '2029', major: 'Undeclared',
    bio: 'First year. I cut hair for my hall and I am looking for a chemistry tutor.',
    avatar: '', color: '#e3d7f5', successfulTrades: 2, ratingSum: 10, ratingCount: 2,
  },
  {
    id: 'nina', name: 'Nina T.', verified: false, classYear: '2027', major: 'Studio Art',
    bio: 'Studio art major. I bake, I paint, and I am after a proper easel.',
    instagram: 'nina.bakes', avatar: '', color: '#f9d9d0', successfulTrades: 7, ratingSum: 32.9, ratingCount: 7,
  },
]

export const posts: Post[] = [
  // ---------- Amber ----------
  {
    id: 'p-lamp', kind: 'listing', type: 'good', ownerId: 'amber', title: 'Desk lamp',
    description: 'Warm LED desk lamp with three brightness levels and a USB port in the base. Barely used, I got a second one as a gift.',
    category: 'Dorm decor', images: ['photos/lamp.jpg'], createdAt: daysAgo(3), condition: 'Like new',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Desk chair'], openToOther: true, status: 'live',
  },
  {
    id: 'p-gel', kind: 'listing', type: 'service', ownerId: 'amber', title: 'Gel manicures',
    description: 'Professional gel manicures in my dorm. Long-lasting, clean, and customized colors and designs. Takes about an hour, I have over 40 colors.',
    category: 'Beauty', images: ['photos/nails.jpg'], createdAt: daysAgo(9), frequency: 'recurring', acceptKind: 'both',
    social: 'amber.nails', tradeOptions: ['Desk chair'], openToOther: true, status: 'live',
  },
  {
    id: 'p-bike', kind: 'listing', type: 'good', ownerId: 'amber', title: 'Bike',
    description: 'Blue commuter bike, 26 inch frame. Rides great, new brake pads this fall.',
    category: 'Sports & outdoors', images: ['photos/bike.jpg'], createdAt: daysAgo(40), condition: 'Good',
    frequency: 'one-time', acceptKind: 'goods', tradeOptions: ['Desk chair'], openToOther: false, status: 'traded',
  },
  {
    id: 'p-gradphotos-amber', kind: 'listing', type: 'service', ownerId: 'amber', title: 'Graduation photos',
    description: 'I helped a friend shoot grad photos last spring. Ended the listing after the season.',
    category: 'Photo & video', images: ['photos/camera.jpg'], createdAt: daysAgo(120), frequency: 'one-time', acceptKind: 'both',
    tradeOptions: ['Desk chair'], openToOther: true, status: 'ended',
  },
  {
    id: 'r-chair-amber', kind: 'request', type: 'good', ownerId: 'amber', title: 'Desk chair',
    description: 'Any sturdy chair works. Mine broke and I am sitting on a storage bin.',
    category: 'Furniture', images: ['photos/chair.jpg'], createdAt: daysAgo(1), tradeOptions: ['Desk lamp', 'Gel manicures'],
    openToOther: true, status: 'open', neededBy: dateIn(7),
  },

  // ---------- Max ----------
  {
    id: 'p-chair', kind: 'listing', type: 'good', ownerId: 'max', title: 'Desk chair',
    description: 'Black mesh rolling chair, adjustable height, one small scuff on the back. Sturdy and comfortable for long study nights.',
    category: 'Furniture', images: ['photos/chair.jpg'], createdAt: daysAgo(2), condition: 'Good',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Statics textbook', 'Guitar lessons'], openToOther: true, status: 'live',
  },
  {
    id: 'p-bikefix', kind: 'listing', type: 'service', ownerId: 'max', title: 'Bike tune-ups',
    description: 'Brake adjustment, chain cleaning, flat repair, derailleur tuning. I have my own stand and tools.',
    category: 'Tech help', images: ['photos/tools.jpg'], createdAt: daysAgo(14), frequency: 'recurring', acceptKind: 'both',
    tradeOptions: ['Statics textbook', 'Guitar lessons'], openToOther: true, status: 'live',
  },
  {
    id: 'p-headphones', kind: 'listing', type: 'good', ownerId: 'max', title: 'Over-ear headphones',
    description: 'Noise cancelling, case and cable included. Upgraded so these are looking for a new desk.',
    category: 'Electronics', images: ['photos/headphones.jpg'], createdAt: daysAgo(5), condition: 'Like new',
    frequency: 'one-time', acceptKind: 'goods', tradeOptions: ['Statics textbook'], openToOther: false, status: 'live',
  },

  // ---------- Priya ----------
  {
    id: 'p-calc', kind: 'listing', type: 'service', ownerId: 'priya', title: 'Calculus tutoring',
    description: 'MATH 1210/1220 and 1310. I tutored for the math department last year. One hour sessions in Clemons.',
    category: 'Tutoring', images: ['photos/chalkboard.jpg'], createdAt: daysAgo(6), frequency: 'one-time', acceptKind: 'both',
    social: 'priya.studies', tradeOptions: ['Ride to the airport'], openToOther: true, status: 'live',
  },
  {
    id: 'p-textbooks', kind: 'listing', type: 'good', ownerId: 'priya', title: 'Organic chemistry textbooks',
    description: 'Klein Organic Chemistry 4th edition plus the solutions manual. Some highlighting in the first six chapters.',
    category: 'Books & supplies', images: ['photos/books.jpg'], createdAt: daysAgo(8), condition: 'Good',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Ride to the airport'], openToOther: true, status: 'live',
  },
  {
    id: 'r-ride-priya', kind: 'request', type: 'service', ownerId: 'priya', title: 'Ride to the airport',
    description: 'Flying out for winter break, early morning. Happy to cover gas and throw in tutoring.',
    category: 'Rides & errands', images: ['photos/airplane.jpg'], createdAt: daysAgo(2), tradeOptions: ['Calculus tutoring'],
    openToOther: true, status: 'open', neededBy: dateIn(13),
  },

  // ---------- Leo ----------
  {
    id: 'p-gradphotos', kind: 'listing', type: 'service', ownerId: 'leo', title: 'Grad photo session',
    description: 'One hour session around the Rotunda and the Lawn, 25 edited photos delivered in a week.',
    category: 'Photo & video', images: ['photos/camera.jpg'], createdAt: daysAgo(4), frequency: 'one-time', acceptKind: 'both',
    social: 'leo.shoots', tradeOptions: ['Tripod'], openToOther: true, status: 'live',
  },
  {
    id: 'p-backpack', kind: 'listing', type: 'good', ownerId: 'leo', title: 'Camera backpack',
    description: 'Padded insert, fits a body and two lenses, laptop sleeve. Water resistant.',
    category: 'Clothing', images: ['photos/backpack.jpg'], createdAt: daysAgo(7), condition: 'Good',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Tripod'], openToOther: true, status: 'live',
  },
  {
    id: 'r-tripod-leo', kind: 'request', type: 'good', ownerId: 'leo', title: 'Tripod',
    description: 'Anything that holds a mirrorless body steady. Shooting a club event soon.',
    category: 'Electronics', images: ['photos/tripod.jpg'], createdAt: daysAgo(3), tradeOptions: ['Grad photo session'],
    openToOther: true, status: 'open', neededBy: dateIn(3),
  },

  // ---------- Jordan ----------
  {
    id: 'p-fridge', kind: 'listing', type: 'good', ownerId: 'jordan', title: 'Mini fridge',
    description: 'Compact 1.7 cu ft fridge with a tiny freezer shelf. Clean, works perfectly, I ended up with two.',
    category: 'Kitchen', images: ['photos/fridge.jpg'], createdAt: daysAgo(1), condition: 'Good',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Bike'], openToOther: true, status: 'live',
  },
  {
    id: 'r-bike-jordan', kind: 'request', type: 'good', ownerId: 'jordan', title: 'Bike',
    description: 'Anything rideable. I will take a project bike if it has a frame and two wheels.',
    category: 'Sports & outdoors', images: ['photos/bike-parked.jpg'], createdAt: daysAgo(5), tradeOptions: ['Mini fridge', 'Dorm haircuts'],
    openToOther: true, status: 'open', neededBy: null,
  },
  {
    id: 'r-haircut-jordan', kind: 'request', type: 'service', ownerId: 'jordan', title: 'Suit pressing before formal',
    description: 'Just a quick steam and press. Formal is at the end of the week.',
    category: 'Other', images: ['photos/clothes.jpg'], createdAt: daysAgo(1), tradeOptions: [],
    openToOther: true, status: 'closed', neededBy: dateIn(4),
  },

  // ---------- Nina ----------
  {
    id: 'p-cake', kind: 'listing', type: 'service', ownerId: 'nina', title: 'Custom birthday cakes',
    description: 'Two layer cakes with hand lettered messages. Give me three days notice and a flavor.',
    category: 'Food', images: ['photos/cake.jpg'], createdAt: daysAgo(10), frequency: 'recurring', acceptKind: 'both',
    social: 'nina.bakes', tradeOptions: ['Standing easel', 'Brow threading'], openToOther: true, status: 'live',
  },
  {
    id: 'p-posters', kind: 'listing', type: 'good', ownerId: 'nina', title: 'Hand-painted dorm posters',
    description: 'Three 18x24 acrylic posters, abstract shapes in warm colors. Taking up wall space I no longer have.',
    category: 'Dorm decor', images: ['photos/painting.jpg'], createdAt: daysAgo(12), condition: 'New',
    frequency: 'one-time', acceptKind: 'both', tradeOptions: ['Standing easel', 'Brow threading'], openToOther: true, status: 'live',
  },
  {
    id: 'r-easel-nina', kind: 'request', type: 'good', ownerId: 'nina', title: 'Standing easel',
    description: 'Wooden or aluminum, anything that holds a 24 inch canvas.',
    category: 'Other', images: ['photos/canvas.jpg'], createdAt: daysAgo(6), tradeOptions: ['Custom birthday cakes', 'Hand-painted dorm posters'],
    openToOther: true, status: 'open', neededBy: dateIn(20),
  },
  {
    id: 'r-brow-nina', kind: 'request', type: 'service', ownerId: 'nina', title: 'Brow threading',
    description: 'Someone who threads and is not booked three weeks out. Happy to trade baked goods.',
    category: 'Beauty', images: ['photos/makeup.jpg'], createdAt: daysAgo(4), tradeOptions: ['Custom birthday cakes', 'Hand-painted dorm posters'],
    openToOther: true, status: 'open', neededBy: dateIn(10),
  },
]

const PREVIOUS_DEMO_TRADE_OPTIONS: Record<string, string[]> = {
  'p-lamp': ['Meal swipe', 'Coffee'],
  'p-gel': ['Meal swipe', 'Brow threading'],
  'p-bike': ['Desk chair', 'Mini fridge'],
  'p-gradphotos-amber': ['Coffee'],
  'p-chair': ['Desk lamp', 'Gel manicure', 'Coffee'],
  'p-bikefix': ['Meal swipe', 'Snacks', 'Tutoring'],
  'p-headphones': ['Meal swipe', 'Desk lamp'],
  'p-calc': ['Coffee', 'Spanish practice'],
  'p-textbooks': ['Coffee', 'Snacks'],
  'p-gradphotos': ['Haircut', 'Meal swipe', 'Gel manicure'],
  'p-backpack': ['Snacks', 'Coffee'],
  'p-fridge': ['Desk lamp', 'Textbooks', 'Tutoring'],
  'p-cake': ['Gel manicure', 'Photos', 'Ride to the airport'],
  'p-posters': ['Coffee', 'Snacks'],
  'p-guitar': ['Bike', 'Headphones', 'Tutoring'],
  'p-records': ['Coffee', 'Snacks'],
  'p-plants': ['Coffee', 'Meal swipe', 'Posters'],
  'p-coats': ['Gel manicure', 'Textbooks'],
  'p-laptopstand': ['Coffee', 'Desk lamp'],
  'p-tripod': ['Photos', 'Meal swipe'],
  'p-citybike': ['Bike tune-up', 'Desk chair'],
  'p-mugs': ['Coffee', 'Custom cake', 'Plants'],
  'p-oldchair': ['Coffee'],
  'p-lessons': ['Meal swipe', 'Tutoring', 'Haircut'],
  'p-mealprep': ['Textbooks', 'Ride to the airport', 'Gel manicure'],
  'p-haircuts': ['Snacks', 'Meal swipe', 'Photos'],
  'p-makeup': ['Grad photos', 'Coffee'],
  'p-proofread': ['Coffee', 'Meal swipe'],
  'p-headshots': ['Meal swipe', 'Essay proofreading'],
  'r-ride-priya': ['Tutoring', 'Coffee'],
  'r-tripod-leo': ['Photos', 'Coffee'],
  'r-bike-jordan': ['Textbooks', 'Mini fridge'],
  'r-haircut-jordan': ['Snacks', 'Laundry pods'],
  'r-easel-nina': ['Custom cake', 'Posters'],
  'r-brow-nina': ['Custom cake', 'Posters'],
  'r-guitar-tess': ['Meal prep', 'Plants'],
  'r-coffee-sam': ['Guitar lesson', 'Novels'],
  'r-textbook-max': ['Bike tune-up', 'Tripod'],
  'r-coat-priya': ['Tutoring', 'Essay proofreading'],
  'r-lamp-leo': ['Headshots', 'Photos'],
  'r-movers-tess': ['Meal prep', 'Plants'],
  'r-lessons-max': ['Bike tune-up', 'Meal swipe'],
  'r-photos-sam': ['Guitar lesson', 'Novels'],
  'r-tutor-jordan': ['Haircut', 'Snacks'],
  'r-mirror-amber': ['Gel manicure'],
}

const PREVIOUS_V13_TRADE_OPTIONS: Record<string, string[]> = {
  'r-chair-amber': ['Desk lamp', 'Gel manicure'],
  'p-haircuts': ['Bike', 'Haircut before formal'],
  'p-citybike': ['Bike', 'Haircut before formal'],
  'p-fridge': ['Bike', 'Haircut before formal'],
  'p-guitar': ['Coffee maker', 'Photos of my open mic set'],
  'p-records': ['Coffee maker', 'Photos of my open mic set'],
  'p-lessons': ['Coffee maker', 'Photos of my open mic set'],
}

export function migrateDemoTradeOptions(savedPosts: Post[]) {
  const currentOptions = new Map(posts.map(post => [post.id, post.tradeOptions]))
  for (const post of savedPosts) {
    const previous = PREVIOUS_V13_TRADE_OPTIONS[post.id] || PREVIOUS_DEMO_TRADE_OPTIONS[post.id]
    const current = currentOptions.get(post.id)
    const matchesPrevious = previous && JSON.stringify(post.tradeOptions) === JSON.stringify(previous)
    if (matchesPrevious && current) {
      post.tradeOptions = [...current]
    }
    if (post.id === 'r-haircut-jordan' && matchesPrevious) {
      post.status = 'closed'
    }
    if (post.id === 'r-coffee-sam' && post.title === 'Coffee maker') {
      post.title = 'Electric kettle'
      if (post.description === 'Drip or French press. My roommate took ours home.') {
        post.description = 'Any small countertop kettle. My last one stopped heating.'
      }
      if (post.images.length === 1 && post.images[0] === 'photos/coffee.jpg') {
        post.images = ['photos/cooking.jpg']
      }
    }
  }
}

export function migrateDemoConversationExamples(conversations: Conversation[]) {
  const updates: Record<string, Record<string, string>> = {
    'c-max': { 'It is! I am open to a meal swipe or coffee for it.': 'It is! I am looking for a desk chair in exchange.' },
    'c-jordan-priya': {
      'You are a lifesaver. I can do a haircut or bring snacks, your pick.': 'You are a lifesaver. I can offer my dorm haircut listing.',
      'Snacks, obviously. Thursday evening in Clemons?': 'That works. Thursday evening in Clemons?',
    },
  }
  for (const conversation of conversations) {
    const messages = updates[conversation.id]
    if (!messages) continue
    for (const message of conversation.messages) {
      if (messages[message.text]) message.text = messages[message.text]
    }
  }
}

export const conversations: Conversation[] = [
  // Negotiating with a pending trade proposal, Amber <-> Max
  {
    id: 'c-max', postId: 'p-lamp', participants: ['amber', 'max'], createdAt: daysAgo(1),
    readAt: { amber: daysAgo(1), max: minsAgo(2) },
    messages: [
      { id: 'm1', senderId: 'max', text: 'Hey! Is the desk lamp still available?', at: minsAgo(180) },
      { id: 'm2', senderId: 'amber', text: 'It is! I am looking for a desk chair in exchange.', at: minsAgo(140) },
      { id: 'm3', senderId: 'max', text: 'I actually have a desk chair I am trying to move. Would you consider swapping?', at: minsAgo(3) },
      { id: 'm4', senderId: 'system', text: 'Max R. proposed a trade.', at: minsAgo(2) },
    ],
    trade: {
      offers: {
        amber: [{ id: 't1', label: 'Desk lamp', postId: 'p-lamp', detail: 'Listing · One-time' }],
        max: [{ id: 't2', label: 'Desk chair', postId: 'p-chair', detail: 'Listing · One-time' }],
      },
      proposal: {
        id: 'pr-max-1', by: 'max', at: minsAgo(2), status: 'pending',
        offers: {
          amber: [{ id: 't1', label: 'Desk lamp', postId: 'p-lamp', detail: 'Listing · One-time' }],
          max: [{ id: 't2', label: 'Desk chair', postId: 'p-chair', detail: 'Listing · One-time' }],
        },
      },
      history: [], meetup: null, status: 'negotiating', completedBy: [], ratings: [],
    },
  },
  // Accepted, meetup suggested but not yet confirmed, Amber <-> Nina
  {
    id: 'c-nina', postId: 'p-cake', participants: ['amber', 'nina'], createdAt: daysAgo(2),
    readAt: { amber: minsAgo(300), nina: minsAgo(90) },
    messages: [
      { id: 'm1', senderId: 'amber', text: 'Could I trade a gel set for a birthday cake? My roommate turns 20 next week.', at: daysAgo(2) },
      { id: 'm2', senderId: 'system', text: 'Amber S. proposed a trade.', at: daysAgo(2) },
      { id: 'm3', senderId: 'system', text: 'Nina T. accepted the trade.', at: minsAgo(120) },
      { id: 'm4', senderId: 'nina', text: 'Deal! I suggested a time, let me know if it works.', at: minsAgo(90) },
    ],
    trade: {
      offers: {
        amber: [{ id: 't1', label: 'Gel manicures', postId: 'p-gel', detail: 'Listing · Recurring' }],
        nina: [{ id: 't2', label: 'Custom birthday cakes', postId: 'p-cake', detail: 'Listing · Recurring' }],
      },
      proposal: {
        id: 'pr-nina-1', by: 'amber', at: daysAgo(2), status: 'accepted',
        offers: {
          amber: [{ id: 't1', label: 'Gel manicures', postId: 'p-gel', detail: 'Listing · Recurring' }],
          nina: [{ id: 't2', label: 'Custom birthday cakes', postId: 'p-cake', detail: 'Listing · Recurring' }],
        },
      },
      history: [], meetup: { location: 'Student union', date: dateIn(4), time: '16:30', proposedBy: 'nina', confirmedBy: ['nina'] },
      status: 'negotiating', completedBy: [], ratings: [],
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

const emptyUser = (): UserData => ({ saved: [], groups: [] })

export const userData: Record<string, UserData> = {
  amber: {
    groups: [
      { id: 'g-dorm', name: 'Dorm essentials' },
      { id: 'g-services', name: 'Campus services' },
    ],
    saved: [
      { postId: 'p-chair', groupId: 'g-dorm', savedAt: daysAgo(2) },
      { postId: 'p-fridge', groupId: 'g-dorm', savedAt: daysAgo(50) }, // since traded: shows as unavailable
      { postId: 'p-calc', groupId: 'g-services', savedAt: daysAgo(4) },
      { postId: 'p-cake', groupId: 'g-services', savedAt: daysAgo(5) },
    ],
  },
  max: {
    groups: [{ id: 'g-max-1', name: 'Dorm upgrades' }],
    saved: [
      { postId: 'p-lamp', groupId: 'g-max-1', savedAt: daysAgo(1) },
    ],
  },
  priya: emptyUser(),
  leo: emptyUser(),
  jordan: emptyUser(),
  nina: emptyUser(),
}

/* ------------------------------------------------------------------ */
/* more sample content                                                 */
/* ------------------------------------------------------------------ */

students.push(
  {
    id: 'sam', name: 'Sam O.', verified: false, classYear: '2027', major: 'Music',
    bio: 'Music minor. Guitar lessons, open mics, and too many records.',
    instagram: 'sam.strums', avatar: '', color: '#cdeae6', successfulTrades: 9, ratingSum: 42.3, ratingCount: 9,
  },
  {
    id: 'tess', name: 'Tess W.', verified: false, classYear: '2026', major: 'Environmental Science',
    bio: 'Environmental science. I grow more plants than my apartment can hold and I meal prep on Sundays.',
    avatar: '', color: '#e9e2c8', successfulTrades: 5, ratingSum: 24, ratingCount: 5,
  },
)

type Extra = Partial<Post> & Pick<Post, 'id' | 'ownerId' | 'title' | 'description' | 'category'> & { photo: string; days: number }

const good = (e: Extra): Post => ({
  kind: 'listing', type: 'good', images: [`photos/${e.photo}.jpg`], createdAt: daysAgo(e.days), condition: 'Good',
  frequency: 'one-time', acceptKind: 'both', tradeOptions: [], openToOther: true, status: 'live', ...e,
} as Post)
const service = (e: Extra): Post => ({
  kind: 'listing', type: 'service', images: [`photos/${e.photo}.jpg`], createdAt: daysAgo(e.days),
  frequency: 'recurring', acceptKind: 'both', tradeOptions: [], openToOther: true, status: 'live', ...e,
} as Post)
const request = (e: Extra & { type: Post['type'] }): Post => ({
  kind: 'request', images: [`photos/${e.photo}.jpg`], createdAt: daysAgo(e.days), tradeOptions: [], openToOther: true,
  status: 'open', neededBy: null, ...e,
} as Post)

posts.push(
  // goods
  good({ id: 'p-guitar', ownerId: 'sam', title: 'Acoustic guitar', photo: 'guitar', days: 2, category: 'Other', condition: 'Good',
    description: 'Full size dreadnought with a gig bag. A few dings on the body, plays and stays in tune. Great first guitar.',
    tradeOptions: ['Electric kettle', 'Photos of my open mic set'] }),
  good({ id: 'p-records', ownerId: 'sam', title: 'Paperback novel bundle', photo: 'books-row', days: 6, category: 'Books & supplies', condition: 'Well-loved',
    description: 'Seven novels from my lit seminars. Spines are creased, pages are clean.', tradeOptions: ['Electric kettle', 'Photos of my open mic set'] }),
  good({ id: 'p-plants', ownerId: 'tess', title: 'Potted cactus garden', photo: 'plant', days: 1, category: 'Dorm decor', condition: 'New',
    description: 'Small terracotta pot with five cacti I propagated. Needs water about twice a month. I have several.', tradeOptions: ['Beginner guitar', 'Help moving a couch'] }),
  good({ id: 'p-coats', ownerId: 'tess', title: 'Thrifted spring wardrobe', photo: 'clothes', days: 9, category: 'Clothing', condition: 'Like new',
    description: 'Six linen and cotton tops, sizes S to M. Washed and ready. Take one or take the rack.', tradeOptions: ['Beginner guitar', 'Help moving a couch'], acceptKind: 'both' }),
  good({ id: 'p-laptopstand', ownerId: 'priya', title: 'Laptop and desk setup', photo: 'laptop', days: 3, category: 'Electronics', condition: 'Like new',
    description: 'Aluminium laptop stand and a glass desk vase. Bought for a room I no longer have.', tradeOptions: ['Ride to the airport'] }),
  good({ id: 'p-tripod', ownerId: 'max', title: 'Camera tripod', photo: 'tripod', days: 4, category: 'Electronics', condition: 'Good',
    description: 'Aluminium tripod, extends to about five feet, quick release plate included.', tradeOptions: ['Statics textbook'] }),
  good({ id: 'p-citybike', ownerId: 'jordan', title: 'Hiking backpack', photo: 'backpack', days: 11, category: 'Sports & outdoors', condition: 'Fair',
    description: 'Forty litre pack from a summer of trail work. One zip sticks and the straps are faded, otherwise solid.', tradeOptions: ['Chemistry tutor'] }),
  good({ id: 'p-mugs', ownerId: 'nina', title: 'Hand-glazed coffee mugs', photo: 'coffee', days: 5, category: 'Kitchen', condition: 'New',
    description: 'Set of two mugs from my ceramics studio. Dishwasher safe, every pair a little different.', tradeOptions: ['Standing easel', 'Brow threading'] }),
  // a past listing for someone other than Amber
  good({ id: 'p-oldchair', ownerId: 'max', title: 'Folding study chair', photo: 'chair', days: 60, category: 'Furniture', status: 'ended',
    description: 'Ended after the semester rush.', tradeOptions: ['Statics textbook'] }),

  // services
  service({ id: 'p-lessons', ownerId: 'sam', title: 'Beginner guitar lessons', photo: 'guitar', days: 3, category: 'Music', social: 'sam.strums',
    description: 'Forty five minute lessons in the music library practice rooms. Chords, strumming, and one song you actually like by week three.',
    tradeOptions: ['Electric kettle', 'Photos of my open mic set'] }),
  service({ id: 'p-mealprep', ownerId: 'tess', title: 'Sunday meal prep', photo: 'cooking', days: 2, category: 'Food',
    description: 'I cook four vegetarian lunches for you on Sunday, you bring containers. Rotating menu, always one stir fry.',
    tradeOptions: ['Beginner guitar', 'Help moving a couch'], acceptKind: 'both' }),
  service({ id: 'p-haircuts', ownerId: 'jordan', title: 'Dorm haircuts', photo: 'scissors', days: 7, category: 'Beauty', frequency: 'recurring',
    description: 'Trims and simple fades in the first floor lounge. I cut hair for my whole hall last year.', tradeOptions: ['Bike'] }),
  service({ id: 'p-makeup', ownerId: 'nina', title: 'Formal makeup', photo: 'makeup', days: 8, category: 'Beauty', frequency: 'one-time', social: 'nina.bakes',
    description: 'Soft glam for formals and grad photos. I bring my own kit and sanitised brushes. About forty minutes.', tradeOptions: ['Standing easel', 'Brow threading'] }),
  service({ id: 'p-proofread', ownerId: 'priya', title: 'Essay proofreading', photo: 'laptop', days: 5, category: 'Tutoring', frequency: 'one-time',
    description: 'Grammar, structure and citations for essays up to ten pages. Two day turnaround.', tradeOptions: ['Ride to the airport'], acceptKind: 'both' }),
  service({ id: 'p-headshots', ownerId: 'leo', title: 'LinkedIn headshots', photo: 'tripod', days: 9, category: 'Photo & video', frequency: 'recurring', social: 'leo.shoots',
    description: 'Fifteen minutes against a clean wall in good light, five edited photos the same evening.', tradeOptions: ['Tripod'] }),

  // requests
  request({ id: 'r-guitar-tess', ownerId: 'tess', type: 'good', title: 'Beginner guitar', photo: 'guitar', days: 2, category: 'Other',
    description: 'Borrow or keep. I want to learn over winter break.',     tradeOptions: ['Sunday meal prep', 'Potted cactus garden'], neededBy: dateIn(9) }),
  request({   id: 'r-coffee-sam', ownerId: 'sam', type: 'good', title: 'Electric kettle', photo: 'cooking', days: 3, category: 'Kitchen',
  description: 'Any small countertop kettle. My last one stopped heating.', tradeOptions: ['Beginner guitar lessons', 'Paperback novel bundle'], neededBy: dateIn(2) }),
  request({ id: 'r-textbook-max', ownerId: 'max', type: 'good', title: 'Statics textbook', photo: 'books', days: 4, category: 'Books & supplies',
    description: 'Hibbeler, any recent edition. Only need it through finals.', tradeOptions: ['Bike tune-ups', 'Camera tripod'], neededBy: dateIn(5) }),
  request({ id: 'r-coat-priya', ownerId: 'priya', type: 'good', title: 'Winter coat', photo: 'clothes', days: 6, category: 'Clothing',
    description: 'Size small, anything warm. Mine did not survive the laundry room.', tradeOptions: ['Calculus tutoring', 'Essay proofreading'] }),
  request({ id: 'r-lamp-leo', ownerId: 'leo', type: 'good', title: 'Desk lamp', photo: 'lamp', days: 1, category: 'Dorm decor',
    description: 'Something bright for editing at night.', tradeOptions: ['LinkedIn headshots', 'Grad photo session'], neededBy: dateIn(6) }),
  request({ id: 'r-movers-tess', ownerId: 'tess', type: 'service', title: 'Help moving a couch', photo: 'chair', days: 2, category: 'Rides & errands',
    description: 'Two flights of stairs, one couch. Twenty minutes of your life.', tradeOptions: ['Sunday meal prep', 'Potted cactus garden'], neededBy: dateIn(1) }),
  request({ id: 'r-lessons-max', ownerId: 'max', type: 'service', title: 'Guitar lessons', photo: 'guitar', days: 5, category: 'Music',
    description: 'Total beginner. I own a guitar and one chord.', tradeOptions: ['Bike tune-ups', 'Camera tripod'] }),
  request({ id: 'r-photos-sam', ownerId: 'sam', type: 'service', title: 'Photos of my open mic set', photo: 'camera', days: 1, category: 'Photo & video',
    description: 'Thursday night at the coffeehouse, three songs. Ten good photos is plenty.', tradeOptions: ['Beginner guitar lessons', 'Paperback novel bundle'], neededBy: dateIn(5) }),
  request({ id: 'r-tutor-jordan', ownerId: 'jordan', type: 'service', title: 'Chemistry tutor', photo: 'chalkboard', days: 3, category: 'Tutoring',
    description: 'CHEM 1410, the final is coming and stoichiometry is not my friend.', tradeOptions: ['Dorm haircuts', 'Mini fridge'], neededBy: dateIn(8) }),
  // a closed request so the Closed tab has an example
  request({ id: 'r-mirror-amber', ownerId: 'amber', type: 'good', title: 'Standing mirror', photo: 'clothes', days: 30, category: 'Dorm decor',
    description: 'Found one, thank you!', tradeOptions: ['Gel manicures'], status: 'closed' }),
)

type Msg = [from: string, text: string, minsAgo: number]
const thread = (list: Msg[]) => list.map(([from, text, m], i) => ({ id: `m${i + 1}`, senderId: from as any, text, at: minsAgo(m) }))
const item = (label: string, postId?: string, detail = 'Listing · One-time') => ({ id: uid2(), label, postId, detail: postId ? detail : 'Custom offer' })
let n2 = 0
function uid2() { n2 += 1; return `ts${n2}` }
const noTrade = (a: string, b: string) => ({ offers: { [a]: [], [b]: [] }, proposal: null, history: [], meetup: null, status: 'negotiating' as const, completedBy: [], ratings: [] })

function agreed(a: string, b: string, give: ReturnType<typeof item>[], get: ReturnType<typeof item>[], by: string, status: 'pending' | 'accepted') {
  const offers = { [a]: give, [b]: get }
  return { offers, proposal: { id: uid2(), by, at: daysAgo(1), status, offers: JSON.parse(JSON.stringify(offers)) }, history: [] as any[] }
}

// fuller history on the conversations Amber already has
conversations.find(c => c.id === 'c-leo')!.messages = thread([
  ['amber', 'Is the camera backpack still around?', 60 * 26],
  ['leo', 'Yep! It has a padded insert and a laptop sleeve.', 60 * 25],
  ['amber', 'Would you take a gel set for it? Or I have a desk lamp.', 60 * 24],
  ['leo', 'Hmm, I could use the lamp actually. Is it bright enough to edit by?', 60 * 20],
  ['amber', 'Three brightness levels and a USB port in the base.', 60 * 19],
  ['leo', 'Yep! Can you add the chargers too? I saw them in your listing photos', 180],
])
conversations.find(c => c.id === 'c-priya')!.messages.splice(2, 0,
  { id: 'mx1', senderId: 'priya', text: 'Which chapters is the midterm on?', at: daysAgo(2.4) },
  { id: 'mx2', senderId: 'amber', text: 'Integration by parts and series. Series is the problem.', at: daysAgo(2.3) },
  { id: 'mx3', senderId: 'priya', text: 'Bring your practice exam and we will go through it.', at: daysAgo(2.2) },
)

conversations.push(
  // Amber: plain chat
  {
    id: 'c-sam', postId: 'p-lessons', participants: ['amber', 'sam'], createdAt: daysAgo(2), readAt: { amber: minsAgo(30), sam: minsAgo(30) },
    messages: thread([
      ['amber', 'Hi! Do you teach total beginners? I have never held a guitar.', 60 * 30],
      ['sam', 'That is my favourite kind. Do you have one to practise on?', 60 * 29],
      ['amber', 'Not yet. Is the acoustic you listed still up?', 60 * 28],
      ['sam', 'It is. I could do the guitar and two lessons for a few gel sets, my sister has been asking.', 60 * 5],
      ['amber', 'Ooh. Let me think about what is fair and send you an offer.', 30],
    ]),
    trade: noTrade('amber', 'sam'),
  },
  // Amber: offer sent, waiting
  {
    id: 'c-tess', postId: 'p-plants', participants: ['amber', 'tess'], createdAt: daysAgo(1), readAt: { amber: minsAgo(200), tess: daysAgo(2) },
    messages: thread([
      ['amber', 'These are so cute. Would you trade one for a gel manicure?', 60 * 8],
      ['tess', 'Maybe! I have never had gel done. How long does it last?', 60 * 7],
      ['amber', 'About two weeks. I will send the offer so you can see it.', 60 * 6],
      ['system', 'Amber S. proposed a trade.', 200],
    ]),
    trade: { ...agreed('amber', 'tess', [item('Gel manicures', 'p-gel', 'Listing · Recurring')], [item('Potted cactus garden', 'p-plants', 'Listing · Recurring')], 'amber', 'pending'),
      meetup: null, status: 'negotiating', completedBy: [], ratings: [] },
  },
  // Amber: an older completed trade
  {
    id: 'c-nina-old', postId: 'p-posters', participants: ['amber', 'nina'], createdAt: daysAgo(25), readAt: { amber: daysAgo(18), nina: daysAgo(18) },
    messages: thread([
      ['amber', 'I love the orange poster. Would you do a manicure swap?', 60 * 24 * 25],
      ['nina', 'Yes please. I have a gallery opening next week.', 60 * 24 * 24.8],
      ['system', 'Amber S. proposed a trade.', 60 * 24 * 24.5],
      ['system', 'Nina T. accepted the trade.', 60 * 24 * 24],
      ['system', 'Meetup confirmed: Library, Nov 14 at 4:00 PM.', 60 * 24 * 23],
      ['nina', 'The nails got more compliments than the paintings.', 60 * 24 * 19],
      ['system', 'Trade completed.', 60 * 24 * 19],
    ]),
    trade: { ...agreed('amber', 'nina', [item('Gel manicures', 'p-gel', 'Listing · Recurring')], [item('Hand-painted dorm posters', 'p-posters', 'Listing · Recurring')], 'amber', 'accepted'),
      meetup: { location: 'Library', date: '2026-11-14', time: '16:00', proposedBy: 'nina', confirmedBy: ['nina', 'amber'] },
      status: 'completed', completedBy: ['amber', 'nina'], completedAt: daysAgo(19),
      ratings: [
        { by: 'amber', of: 'nina', stars: 5, text: 'Gorgeous poster and so easy to coordinate with.', at: daysAgo(19) },
        { by: 'nina', of: 'amber', stars: 4, text: 'Lovely work, ran a little late.', at: daysAgo(19) },
      ] },
  },
  // other students talking to each other, so every account has an inbox
  {
    id: 'c-max-priya', postId: 'p-bikefix', participants: ['priya', 'max'], createdAt: daysAgo(3), readAt: { priya: minsAgo(400), max: minsAgo(400) },
    messages: thread([
      ['priya', 'My chain keeps slipping. Would you trade a tune-up for a tutoring session?', 60 * 70],
      ['max', 'Definitely, I have a statics exam I am dreading.', 60 * 69],
      ['system', 'Priya N. proposed a trade.', 60 * 68],
      ['system', 'Max R. accepted the trade.', 60 * 60],
      ['system', 'Meetup confirmed: Academic quad, in a few days at 1:00 PM.', 400],
    ]),
    trade: { ...agreed('priya', 'max', [item('Calculus tutoring', 'p-calc')], [item('Bike tune-ups', 'p-bikefix', 'Listing · Recurring')], 'priya', 'accepted'),
      meetup: { location: 'Academic quad', date: dateIn(3), time: '13:00', proposedBy: 'max', confirmedBy: ['max', 'priya'] },
      status: 'confirmed', completedBy: [], ratings: [] },
  },
  {
    id: 'c-leo-jordan', postId: 'p-haircuts', participants: ['leo', 'jordan'], createdAt: daysAgo(1), readAt: { leo: minsAgo(50), jordan: daysAgo(2) },
    messages: thread([
      ['leo', 'Could you do a trim before my shoot on Friday? I can take photos of your cuts for your listing.', 60 * 6],
      ['jordan', 'That would actually help a lot. Send it over.', 60 * 5],
      ['system', 'Leo M. proposed a trade.', 50],
    ]),
    trade: { ...agreed('leo', 'jordan', [item('LinkedIn headshots', 'p-headshots', 'Listing · Recurring')], [item('Dorm haircuts', 'p-haircuts', 'Listing · Recurring')], 'leo', 'pending'),
      meetup: null, status: 'negotiating', completedBy: [], ratings: [] },
  },
  {
    id: 'c-nina-tess', postId: 'r-guitar-tess', participants: ['nina', 'tess'], createdAt: daysAgo(1), readAt: { nina: minsAgo(90), tess: daysAgo(2) },
    messages: thread([
      ['nina', 'I have an old classical guitar at my parents place. Would meal prep for a week be fair?', 60 * 4],
      ['tess', 'More than fair. Does it have all its strings?', 60 * 3],
      ['nina', 'Five of six. I will bring it back after the weekend.', 90],
    ]),
    trade: noTrade('nina', 'tess'),
  },
  {
    id: 'c-sam-max', postId: 'r-lessons-max', participants: ['sam', 'max'], createdAt: daysAgo(2), readAt: { sam: minsAgo(700), max: minsAgo(600) },
    messages: thread([
      ['sam', 'Saw your request. I teach beginners, and my bike has been making a noise since October.', 60 * 40],
      ['max', 'A noise is my speciality. Lesson for a tune-up?', 60 * 39],
      ['system', 'Sam O. proposed a trade.', 60 * 38],
      ['system', 'Max R. accepted the trade.', 60 * 30],
      ['max', 'I suggested Saturday at the union, shout if that does not work.', 600],
    ]),
    trade: { ...agreed('sam', 'max', [item('Beginner guitar lessons', 'p-lessons', 'Listing · Recurring')], [item('Bike tune-ups', 'p-bikefix', 'Listing · Recurring')], 'sam', 'accepted'),
      meetup: { location: 'Student union', date: dateIn(2), time: '11:00', proposedBy: 'max', confirmedBy: ['max'] },
      status: 'negotiating', completedBy: [], ratings: [] },
  },
  {
    id: 'c-jordan-priya', postId: 'r-tutor-jordan', participants: ['priya', 'jordan'], createdAt: daysAgo(2), readAt: { priya: minsAgo(30), jordan: minsAgo(45) },
    messages: thread([
      ['priya', 'I tutored 1410 last year. Happy to help before your final.', 60 * 20],
      ['jordan', 'You are a lifesaver. I can offer my dorm haircut listing.', 60 * 19],
      ['priya', 'That works. Thursday evening in Clemons?', 45],
    ]),
    trade: noTrade('priya', 'jordan'),
  },
)

Object.assign(userData, {
  sam: { groups: [{ id: 'g-sam-1', name: 'For the apartment' }], saved: [
    { postId: 'p-mugs', groupId: 'g-sam-1', savedAt: daysAgo(2) }, { postId: 'p-plants', groupId: 'g-sam-1', savedAt: daysAgo(1) },
    { postId: 'p-headshots', groupId: null, savedAt: daysAgo(3) } ] },
  tess: { groups: [], saved: [{ postId: 'p-guitar', groupId: null, savedAt: daysAgo(1) }, { postId: 'p-lessons', groupId: null, savedAt: daysAgo(1) }] },
  priya: { groups: [{ id: 'g-pri-1', name: 'Winter' }], saved: [{ postId: 'p-coats', groupId: 'g-pri-1', savedAt: daysAgo(2) }, { postId: 'p-bikefix', groupId: null, savedAt: daysAgo(4) }] },
  leo: { groups: [], saved: [{ postId: 'p-lamp', groupId: null, savedAt: daysAgo(1) }, { postId: 'p-tripod', groupId: null, savedAt: daysAgo(2) }] },
  jordan: { groups: [], saved: [{ postId: 'p-calc', groupId: null, savedAt: daysAgo(2) }] },
  nina: { groups: [], saved: [{ postId: 'p-gel', groupId: null, savedAt: daysAgo(20) }, { postId: 'p-plants', groupId: null, savedAt: daysAgo(1) }] },
})
userData.amber.saved.push(
  { postId: 'p-guitar', groupId: null, savedAt: daysAgo(1) },
  { postId: 'p-mealprep', groupId: 'g-services', savedAt: daysAgo(1) },
  { postId: 'p-mugs', groupId: 'g-dorm', savedAt: daysAgo(2) },
)

/** Tags for the sample posts. They show on the post page and link into browse. */
export const SEED_TAGS: Record<string, string[]> = {
  'p-lamp': ['study', 'lighting', 'dorm'],
  'p-gel': ['nails', 'self-care', 'formal'],
  'p-bike': ['cycling', 'commute'],
  'p-gradphotos-amber': ['photography', 'graduation'],
  'r-chair-amber': ['study', 'dorm', 'furniture'],
  'r-mirror-amber': ['dorm', 'decor'],
  'p-chair': ['study', 'dorm', 'furniture'],
  'p-bikefix': ['cycling', 'repairs'],
  'p-headphones': ['audio', 'study'],
  'p-tripod': ['photography', 'gear'],
  'p-oldchair': ['study', 'furniture'],
  'r-textbook-max': ['engineering', 'textbooks'],
  'r-lessons-max': ['music', 'beginner'],
  'p-calc': ['math', 'exam-prep', 'study'],
  'p-textbooks': ['chemistry', 'textbooks', 'pre-med'],
  'r-ride-priya': ['travel', 'break'],
  'p-laptopstand': ['study', 'desk-setup'],
  'p-proofread': ['writing', 'essays'],
  'r-coat-priya': ['winter', 'clothing'],
  'p-gradphotos': ['photography', 'graduation'],
  'p-backpack': ['photography', 'gear'],
  'r-tripod-leo': ['photography', 'gear'],
  'p-headshots': ['photography', 'career'],
  'r-lamp-leo': ['lighting', 'dorm'],
  'p-fridge': ['dorm', 'kitchen'],
  'r-bike-jordan': ['cycling', 'commute'],
  'r-haircut-jordan': ['formal', 'clothing'],
  'p-citybike': ['outdoors', 'travel'],
  'p-haircuts': ['hair', 'self-care', 'formal'],
  'r-tutor-jordan': ['chemistry', 'exam-prep'],
  'p-cake': ['baking', 'birthday'],
  'p-posters': ['art', 'decor', 'dorm'],
  'r-easel-nina': ['art', 'studio'],
  'r-brow-nina': ['self-care', 'formal'],
  'p-mugs': ['handmade', 'kitchen', 'art'],
  'p-makeup': ['formal', 'self-care'],
  'p-guitar': ['music', 'beginner'],
  'p-records': ['reading', 'books'],
  'p-lessons': ['music', 'beginner'],
  'r-coffee-sam': ['kitchen', 'dorm'],
  'r-photos-sam': ['photography', 'music'],
  'p-plants': ['plants', 'decor', 'dorm'],
  'p-coats': ['clothing', 'thrifted'],
  'p-mealprep': ['cooking', 'vegetarian'],
  'r-guitar-tess': ['music', 'beginner'],
  'r-movers-tess': ['moving', 'apartment'],
}
for (const post of posts) {
  if (SEED_TAGS[post.id]) post.tags = [...SEED_TAGS[post.id]]
}

// Sample trades that are already complete follow the same rule as live ones:
// what changed hands is no longer listed or requested.
for (const conversation of conversations) {
  if (conversation.trade.status === 'completed') settleTradePosts(posts, conversation)
}

/** Sample exchange options that pointed at something since traded away or received. */
const COHERENT_TRADE_OPTIONS: Record<string, { from: string[]; to: string[] }> = {
  'p-haircuts': { from: ['Bike'], to: ['Chemistry tutor'] },
  'r-tutor-jordan': { from: ['Dorm haircuts', 'Mini fridge'], to: ['Dorm haircuts', 'Hiking backpack'] },
  'r-easel-nina': { from: ['Custom birthday cakes', 'Hand-painted dorm posters'], to: ['Custom birthday cakes', 'Formal makeup'] },
  'r-brow-nina': { from: ['Custom birthday cakes', 'Hand-painted dorm posters'], to: ['Custom birthday cakes', 'Formal makeup'] },
}
const applyCoherentTradeOptions = (list: Post[]) => {
  for (const post of list) {
    const fix = COHERENT_TRADE_OPTIONS[post.id]
    if (fix && JSON.stringify(post.tradeOptions) === JSON.stringify(fix.from)) post.tradeOptions = [...fix.to]
  }
}
applyCoherentTradeOptions(posts)

/** Brings saved copies of the sample data in line with the current samples:
 *  adds tags, and fixes sample students who offered what they were asking for.
 *  Anything the user has edited is left alone. */
export function migrateDemoCoherence(state: AppState) {
  const seedPost = (id: string) => posts.find(p => p.id === id)
  for (const post of state.posts) {
    if (!post.tags && SEED_TAGS[post.id]) post.tags = [...SEED_TAGS[post.id]]
    const current = seedPost(post.id)
    if (!current) continue
    if ((post.id === 'p-citybike' && post.title === 'City bike with basket') ||
      (post.id === 'r-haircut-jordan' && post.title === 'Haircut before formal')) {
      post.title = current.title
      post.description = current.description
      post.category = current.category
      post.images = [...current.images]
      post.tags = current.tags ? [...current.tags] : post.tags
    }
  }
  const oldBios: Record<string, string[]> = {
    jordan: ['First year, trying to furnish a very empty dorm room.', 'First year. I cut hair for my hall and I am looking for a bike to get around campus.'],
    nina: ['Studio art major. I bake, I letter, I need a bike.'],
  }
  for (const student of state.students) {
    const current = students.find(s => s.id === student.id)
    if (current && oldBios[student.id]?.includes(student.bio)) student.bio = current.bio
  }
  // completed trades retire what changed hands, including trades finished before this rule existed
  for (const conversation of state.conversations) {
    if (conversation.trade.status === 'completed') settleTradePosts(state.posts, conversation)
  }
  applyCoherentTradeOptions(state.posts)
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
