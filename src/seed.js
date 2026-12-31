// Community content that ships with the app (phone-only version: there are no other accounts yet).
// Every post carries a full day-by-day plan, so "Copy plan" makes a real, editable trip.

export const PEOPLE = {
  nikhil: { id: 'nikhil', name: 'Nikhil Chaudhari', short: 'Nikhil', img: 'avatar-nikhil', home: 'Pune', bio: 'Product designer · plans the group trips' },
  rohan: { id: 'rohan', name: 'Rohan Mehta', short: 'Rohan', img: 'avatar-rohan', home: 'Delhi', bio: 'Mountains every winter' },
  priya: { id: 'priya', name: 'Priya Nair', short: 'Priya', img: 'avatar-priya', home: 'Kochi', bio: 'Slow trips, good food, long walks' },
  ananya: { id: 'ananya', name: 'Ananya Rao', short: 'Ananya', img: null, home: 'Bengaluru', bio: 'Organises the office trips' },
  dev: { id: 'dev', name: 'Dev Sharma', short: 'Dev', img: null, home: 'Chandigarh', bio: 'Backpacker · cafés and treks' },
};

const S = (time, title, note = '') => ({ time, title, note });

export const POSTS = [
  {
    id: 'p-goa', by: 'nikhil', destId: 'northgoa', when: 'Feb 2026', photos: ['goa-friends', 'place:northgoa', 'place:southgoa'],
    text: 'Our first trip as a group that actually stuck to a plan. One beach a day, evenings free. Chapora at sunset was the best hour of the trip.',
    days: 4, cost: 9500, likes: 248, comments: [
      { by: 'priya', text: 'Saving this for March! Which shack did you like most?' },
      { by: 'nikhil', text: 'Curlies at Anjuna for sunset, and Thalassa for dinner.' },
    ],
    plan: [
      [S('11:00', 'Check in near Anjuna'), S('16:30', 'Anjuna Beach'), S('18:30', 'Sunset at Curlies')],
      [S('09:00', 'Breakfast at a café in Assagao'), S('11:00', 'Vagator Beach'), S('17:30', 'Chapora Fort at sunset')],
      [S('10:00', 'Fontainhas Latin Quarter walk'), S('13:30', 'Goan thali lunch in Panaji'), S('19:00', 'Saturday night market, Arpora')],
      [S('09:30', 'Slow breakfast'), S('12:00', 'Head home')],
    ],
  },
  {
    id: 'p-manali', by: 'rohan', destId: 'manali', when: 'Jan 2026', photos: ['manali', 'himachal', 'hotspring'],
    text: 'Snow on day 2 and chai in every café. The Hadimba walk at 7 AM was worth the cold. Take the Atal Tunnel road to Sissu if it’s open.',
    days: 5, cost: 14000, likes: 412, comments: [{ by: 'dev', text: 'How were the roads after the snow?' }, { by: 'rohan', text: 'Fine till Solang. Chains needed beyond.' }],
    plan: [
      [S('07:00', 'Arrive by overnight Volvo'), S('11:00', 'Check in, Old Manali'), S('17:00', 'Old Manali cafés')],
      [S('07:00', 'Hadimba Temple walk'), S('10:30', 'Solang Valley snow'), S('19:00', 'Dinner at Johnson’s Café')],
      [S('09:00', 'Sissu via the Atal Tunnel'), S('15:00', 'Back to Manali')],
      [S('10:00', 'Vashisht hot springs'), S('14:00', 'Mall Road and Tibetan market')],
      [S('09:00', 'Slow breakfast'), S('17:00', 'Volvo back home')],
    ],
  },
  {
    id: 'p-udaipur', by: 'priya', destId: 'udaipur', when: 'Oct 2026', photos: ['udaipur', 'udaipur-boat', 'udaipur-rooftop', 'udaipur-street'],
    text: 'A slow weekend: lake mornings, rooftop dinners, no alarms. The boat ride at golden hour is the one thing you shouldn’t skip.',
    days: 3, cost: 9800, likes: 189, comments: [{ by: 'ananya', text: 'This is the kind of trip I need.' }],
    plan: [
      [S('12:00', 'Check in near Lal Ghat'), S('17:00', 'Boat ride on Lake Pichola'), S('20:00', 'Rooftop dinner, Ambrai Ghat')],
      [S('09:00', 'City Palace'), S('13:00', 'Old city lanes and Jagdish Temple'), S('18:00', 'Sajjangarh sunset')],
      [S('08:00', 'Fateh Sagar walk'), S('13:00', 'Head home')],
    ],
  },
  {
    id: 'p-kasol', by: 'dev', destId: 'kasol', when: 'May 2026', photos: ['kasol', 'kasol-cafe', 'trek', 'campfire'],
    text: 'Kheerganga in May: green all the way, a hot spring at the top and a campfire under clear skies. Start the trek by 9 AM.',
    days: 4, cost: 7200, likes: 301, comments: [{ by: 'rohan', text: 'Barshaini or Nakthan route?' }, { by: 'dev', text: 'Nakthan up, Rudranag down.' }],
    plan: [
      [S('08:00', 'Arrive in Kasol'), S('13:00', 'Riverside cafés'), S('17:00', 'Chalal trail walk')],
      [S('08:30', 'Drive to Barshaini'), S('09:30', 'Start Kheerganga trek'), S('16:00', 'Hot spring at the top'), S('20:00', 'Campfire')],
      [S('08:00', 'Trek down'), S('15:00', 'Tosh village')],
      [S('10:00', 'Manikaran Gurudwara'), S('15:00', 'Head home')],
    ],
  },
  {
    id: 'p-coorg', by: 'ananya', destId: 'coorg', when: 'Aug 2026', photos: ['coorg', 'place:coorg', 'place:chikmagalur'],
    text: 'Office trip for 9 people, sorted in one evening. Coffee estate stay, misty mornings and pandi curry. Everyone paid into the trip fund before we left.',
    days: 3, cost: 8400, likes: 156, comments: [{ by: 'nikhil', text: 'Trip fund before leaving is the real hack.' }],
    plan: [
      [S('11:00', 'Coffee estate check-in'), S('16:00', 'Plantation walk'), S('20:00', 'Kodava dinner')],
      [S('08:00', 'Abbey Falls'), S('12:00', 'Dubare elephant camp'), S('18:00', 'Raja’s Seat sunset')],
      [S('09:00', 'Golden Temple, Bylakuppe'), S('14:00', 'Head home')],
    ],
  },
  {
    id: 'p-ladakh', by: 'rohan', destId: 'leh', when: 'Jul 2026', photos: ['place:leh', 'place:spiti'],
    text: 'Two acclimatisation days felt slow, but nobody got sick. Pangong at sunrise and Nubra’s dunes were worth every hairpin.',
    days: 6, cost: 21000, likes: 522, comments: [],
    plan: [
      [S('08:00', 'Land in Leh, rest'), S('17:00', 'Short walk to Shanti Stupa')],
      [S('10:00', 'Leh Palace and market'), S('16:00', 'Hall of Fame')],
      [S('07:00', 'Drive to Nubra via Khardung La'), S('16:00', 'Hunder sand dunes')],
      [S('07:00', 'Nubra to Pangong'), S('18:00', 'Pangong Tso at sunset')],
      [S('05:30', 'Pangong sunrise'), S('09:00', 'Back to Leh via Chang La')],
      [S('09:00', 'Thiksey Monastery'), S('14:00', 'Fly home')],
    ],
  },
];

export const READY = [
  { id: 'r-jaipur', destId: 'jaipur', name: 'Jaipur in 3 days', rating: 4.88, copies: 860, days: 3, cost: 8200,
    plan: [[S('11:00', 'Check in, old city'), S('15:00', 'Hawa Mahal and City Palace'), S('19:00', 'Chokhi Dhani dinner')],
      [S('08:00', 'Amber Fort'), S('12:00', 'Panna Meena ka Kund'), S('17:30', 'Nahargarh sunset')],
      [S('09:00', 'Johari and Bapu bazaar'), S('14:00', 'Head home')]] },
  { id: 'r-udaipur', destId: 'udaipur', name: 'Udaipur slow weekend', rating: 4.95, copies: 640, days: 3, cost: 9800, plan: POSTS[2].plan },
  { id: 'r-kasol', destId: 'kasol', name: 'Kasol & Tosh', rating: 4.81, copies: 410, days: 4, cost: 7200, plan: POSTS[3].plan },
  { id: 'r-rishikesh', destId: 'rishikesh', name: 'Rishikesh long weekend', rating: 4.79, copies: 520, days: 3, cost: 7600,
    plan: [[S('11:00', 'Riverside camp, Shivpuri'), S('13:00', 'Lunch at a river café'), S('16:00', 'Ram Jhula walk'), S('18:30', 'Ganga aarti at Triveni Ghat')],
      [S('09:00', 'White-water rafting'), S('15:00', 'Beatles Ashram'), S('19:00', 'Café hopping, Tapovan')],
      [S('08:00', 'Neer Garh waterfall'), S('13:00', 'Head home')]] },
  { id: 'r-goa', destId: 'northgoa', name: 'Goa with the gang', rating: 4.9, copies: 980, days: 4, cost: 9500, plan: POSTS[0].plan },
  { id: 'r-gokarna', destId: 'gokarna', name: 'Gokarna beach trek', rating: 4.84, copies: 350, days: 3, cost: 6000,
    plan: [[S('10:00', 'Check in near Kudle'), S('16:00', 'Kudle Beach sunset')],
      [S('08:00', 'Beach trek: Kudle → Om → Half Moon → Paradise'), S('15:00', 'Boat back')],
      [S('08:00', 'Mahabaleshwar Temple'), S('12:00', 'Head home')]] },
];

export const COMMUNITIES = [
  { id: 'c-himachal', name: 'Himachal travellers', members: 18400, img: 'himachal', about: 'Routes, road conditions and homestays across Himachal.',
    threads: [
      { id: 't1', by: 'dev', title: 'Is the Atal Tunnel open after snowfall this week?', body: 'Planning Sissu on Saturday. Anyone crossed recently?', replies: [{ by: 'rohan', text: 'Crossed on Tuesday, open till noon. Check the HP police page before you go.' }] },
      { id: 't2', by: 'priya', title: 'Quiet alternative to Kasol in May?', body: 'Want rivers and cafés, fewer crowds.', replies: [{ by: 'dev', text: 'Tirthan Valley. Riverside homestays and Jalori Pass nearby.' }] },
    ] },
  { id: 'c-goa', name: 'Goa beyond the beaches', members: 22100, img: 'goa-friends', about: 'Villages, food and the quieter south.',
    threads: [{ id: 't3', by: 'nikhil', title: 'Best Goan thali in Panaji?', body: 'Going in Feb with 5 friends.', replies: [{ by: 'priya', text: 'Ritz Classic for fish thali. Go before 1 PM.' }] }] },
  { id: 'c-rajasthan', name: 'Rajasthan in winter', members: 15300, img: 'jaipur', about: 'Forts, deserts and the best months to go.',
    threads: [{ id: 't4', by: 'ananya', title: 'Jaisalmer desert camp: Sam or Khuri?', body: 'For a group of 8 in December.', replies: [{ by: 'rohan', text: 'Khuri is quieter. Sam has more choice.' }] }] },
  { id: 'c-weekend', name: 'Weekend getaways from Bengaluru', members: 31200, img: 'coorg', about: 'Under 8 hours from the city.',
    threads: [{ id: 't5', by: 'ananya', title: 'Coorg or Chikmagalur for a first trip?', body: 'Office group, mixed fitness.', replies: [{ by: 'nikhil', text: 'Coorg for estates and easy walks, Chikmagalur if you want a trek.' }] }] },
  { id: 'c-backpack', name: 'Budget backpackers India', members: 40900, img: 'kasol', about: 'Hostels, trains and trips under ₹1,500 a day.', threads: [] },
];
