// Sample trips. Dates are relative to today so the Lisbon trip is always "on day 2".
// Prices, notes, bookings and references are samples; the places and their positions are real.
function ymd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
}

function sampleTrips() {
  const today = ymd(new Date());
  const start = addDays(today, -1);
  const p = (id, name, cat, lat, lng, day, time, cost, mode, note, done) =>
    ({ id, name, cat, lat, lng, day, time, cost: cost || 0, mode: mode || 'walk', note: note || '', done: !!done, area: '', price: '' });
  // For our lists by area. price is per person: 0 is free, '' is not known.
  const pick = (id, area, name, cat, lat, lng, price, note) => ({ ...p(id, name, cat, lat, lng, 0, '', 0, 'walk', note), area, price });
  const inArea = (list, areas) => list.map(x => ({ ...x, area: x.area || Object.keys(areas).find(a => areas[a].includes(x.id)) || '' }));

  return [
    {
      id: 'lisbon', name: 'Lisbon', kind: 'big', place: 'Lisbon, Portugal',
      lat: 38.7079, lng: -9.1366, start, days: 4, people: 2, cur: 'EUR', rate: 1.15, cheap: 15,
      fares: { transit: 1.9, taxiBase: 3.5, taxiKm: 1.1 },
      budget: { flights: 260, stay: 420, food: 260, sights: 120, around: 70, other: 60 },
      places: inArea([
        p('l1', 'Lisbon Airport', 'transport', 38.7742, -9.1342, 1, '11:20', 0, 'walk', 'Land 11:20, terminal 1', true),
        p('l2', 'Our hotel, Baixa', 'stay', 38.7110, -9.1375, 1, '13:00', 0, 'transit', 'Metro red line, then green', true),
        p('l3', 'Praça do Comércio', 'see', 38.7075, -9.1364, 1, '16:00', 0, 'walk', '', true),
        p('l4', 'Sé de Lisboa', 'see', 38.7098, -9.1326, 2, '09:30', 10, 'walk', 'Cathedral. Go early, it gets busy', true),
        p('l5', 'Miradouro de Santa Luzia', 'see', 38.7116, -9.1303, 2, '10:30', 0, 'walk', 'Tiled viewpoint over Alfama'),
        p('l6', 'Castelo de São Jorge', 'see', 38.7139, -9.1335, 2, '11:15', 30, 'walk', 'Tickets on the phone'),
        p('l7', 'Time Out Market', 'eat', 38.7071, -9.1459, 2, '13:30', 36, 'transit', 'Lunch, shared tables'),
        p('l8', 'Convento do Carmo', 'see', 38.7120, -9.1407, 2, '16:00', 14, 'walk', 'Roofless church and museum'),
        p('l9', 'Mosteiro dos Jerónimos', 'see', 38.6979, -9.2068, 3, '10:00', 36, 'transit', 'Book a time slot'),
        p('l10', 'Pastéis de Belém', 'coffee', 38.6975, -9.2032, 3, '11:45', 9, 'walk', 'Queue moves fast; sit inside'),
        p('l11', 'Padrão dos Descobrimentos', 'see', 38.6936, -9.2057, 3, '12:45', 0, 'walk', ''),
        p('l12', 'LX Factory', 'shop', 38.7035, -9.1788, 3, '15:00', 25, 'taxi', 'Bookshop and small stores'),
        p('l13', 'Oceanário de Lisboa', 'see', 38.7636, -9.0937, 4, '10:00', 50, 'transit', 'Near the airport, take the bags'),
        p('l14', 'Lisbon Airport', 'transport', 38.7742, -9.1342, 4, '15:30', 0, 'taxi', 'Flight 17:45'),
        p('l15', 'Miradouro da Senhora do Monte', 'see', 38.7191, -9.1328, 0, '', 0, 'walk', 'Sunset'),
        p('l16', 'Museu Nacional do Azulejo', 'see', 38.7247, -9.1137, 0, '', 16, 'transit', 'If it rains'),
        pick('m1', 'Baixa and Chiado', 'O Trevo', 'eat', 38.71090, -9.14301, 7, 'Pork sandwich at the counter'),
        pick('m2', 'Baixa and Chiado', 'A Brasileira', 'coffee', 38.71068, -9.14201, 6, 'Old café, cheaper standing at the bar'),
        pick('m3', 'Baixa and Chiado', 'Toilets, Largo do Carmo', 'wc', 38.71179, -9.14076, 0, ''),
        pick('m4', 'Mouraria', 'Zé dos Cornos', 'eat', 38.71414, -9.13617, 13, 'Grilled ribs, small and busy'),
        pick('m5', 'Mouraria', 'Zé da Mouraria', 'eat', 38.71610, -9.13494, 18, 'Big portions of cod, lunch'),
        pick('m6', 'Alfama and castle', 'Museu do Fado', 'see', 38.71103, -9.12766, 5, ''),
        pick('m7', 'Alfama and castle', 'Toilets, Santa Luzia', 'wc', 38.71158, -9.13047, 0, 'By the viewpoint'),
        pick('m8', 'Alfama and castle', 'Toilets, near the cathedral', 'wc', 38.70970, -9.13374, 0.5, 'Take coins'),
        pick('m9', 'Belém', 'Pão Pão Queijo Queijo', 'eat', 38.69754, -9.20387, 9, 'Sandwiches, good before the monastery'),
        pick('m10', 'Belém', 'Toilets, Rua de Belém', 'wc', 38.69715, -9.20353, '', 'Automatic, paid'),
        pick('m11', 'Cais do Sodré', 'Manteigaria', 'coffee', 38.70677, -9.14582, 3, 'Custard tarts'),
        pick('m12', 'Cais do Sodré', 'Toilets, Time Out Market', 'wc', 38.70741, -9.14614, 0, '')
      ], {
        'Baixa and Chiado': ['l3', 'l8'], 'Alfama and castle': ['l4', 'l5', 'l6', 'l15'], 'Belém': ['l9', 'l10', 'l11'],
        'Cais do Sodré': ['l7'], 'Alcântara': ['l12'], 'Parque das Nações': ['l13'], 'Xabregas': ['l16']
      }),
      spend: [
        { id: 's1', cat: 'flights', text: 'Return flights for two', amt: 248, cur: 'GBP', date: addDays(start, -40) },
        { id: 's2', cat: 'stay', text: 'Hotel, 3 nights', amt: 405, cur: 'GBP', date: addDays(start, -38) },
        { id: 's3', cat: 'around', text: 'Metro from the airport', amt: 4.8, cur: 'EUR', date: start },
        { id: 's4', cat: 'food', text: 'Dinner, Baixa', amt: 47.5, cur: 'EUR', date: start },
        { id: 's5', cat: 'food', text: 'Breakfast', amt: 11.2, cur: 'EUR', date: today },
        { id: 's6', cat: 'sights', text: 'Sé de Lisboa', amt: 10, cur: 'EUR', date: today }
      ],
      bookings: [
        { id: 'b1', type: 'Flight', title: 'London to Lisbon', date: start, time: '08:35', ref: 'SAMPLE1', note: 'Bags drop closes 07:50' },
        { id: 'b2', type: 'Hotel', title: 'Our hotel, Baixa', date: start, time: '14:00', ref: 'SAMPLE2', note: '3 nights, breakfast not included' },
        { id: 'b3', type: 'Ticket', title: 'Castelo de São Jorge', date: today, time: '11:15', ref: 'SAMPLE3', note: '2 adults' },
        { id: 'b4', type: 'Flight', title: 'Lisbon to London', date: addDays(start, 3), time: '17:45', ref: 'SAMPLE4', note: 'Terminal 1' }
      ],
      todo: [
        { id: 't1', text: 'Passports', done: true }, { id: 't2', text: 'Travel insurance', done: true },
        { id: 't3', text: 'Plug adapters', done: true }, { id: 't4', text: 'Online check-in for the flight home', done: false }
      ]
    },
    {
      id: 'newyork', name: 'New York', kind: 'big', place: 'New York, United States',
      lat: 40.7580, lng: -73.9855, start: addDays(today, 45), days: 6, people: 2, cur: 'USD', rate: 1.3, cheap: 20,
      fares: { transit: 3, taxiBase: 5, taxiKm: 2.5 },
      budget: { flights: 900, stay: 1100, food: 600, sights: 300, around: 150, other: 200 },
      points: [
        { id: 'pn1', pt: 'arrive', name: 'JFK Airport', lat: 40.64295, lng: -73.77937, cat: 'transport', mode: 'transit' },
        { id: 'pn2', pt: 'stay', name: 'Our hotel, Midtown', lat: 40.75560, lng: -73.98480, cat: 'stay', mode: 'transit' },
        { id: 'pn3', pt: 'area', name: 'Manhattan', lat: 40.78866, lng: -73.96030, cat: 'see', mode: 'transit' },
        { id: 'pn4', pt: 'area', name: 'Dumbo, Brooklyn', lat: 40.70291, lng: -73.99012, cat: 'see', mode: 'transit' }
      ],
      places: [
        p('n1', 'JFK Airport', 'transport', 40.64295, -73.77937, 1, '15:00', 0, 'walk', 'Land 15:00'),
        p('n2', 'Our hotel, Midtown', 'stay', 40.75560, -73.98480, 1, '17:30', 0, 'transit', ''),
        pick('n3', 'Midtown', 'Los Tacos No. 1', 'eat', 40.75742, -73.98781, 14, 'Standing only, quick'),
        pick('n4', 'Midtown', 'Toilets, Bryant Park', 'wc', 40.75405, -73.98264, 0, ''),
        pick('n5', 'Midtown', 'Grand Central Terminal', 'see', 40.75269, -73.97725, 0, ''),
        pick('n6', 'Midtown', 'Times Square', 'see', 40.75726, -73.98590, 0, 'After dark'),
        pick('n7', 'Chelsea', 'Chelsea Market', 'eat', 40.74205, -74.00490, 22, 'Food stalls'),
        pick('n8', 'Chelsea', 'The High Line', 'see', 40.74770, -74.00489, 0, ''),
        pick('n9', 'Greenwich Village', "Joe's Pizza", 'eat', 40.73057, -74.00209, 8, 'Slice and a drink'),
        pick('n10', 'Lower East Side', "Katz's Delicatessen", 'eat', 40.72234, -73.98735, 32, 'One pastrami is enough for two'),
        { ...pick('n11', 'Upper East Side', 'Metropolitan Museum of Art', 'see', 40.77944, -73.96338, 30, 'Half a day'), day: 2, time: '10:00', cost: 60, mode: 'transit' },
        { ...pick('n12', 'Upper East Side', 'Central Park', 'see', 40.78277, -73.96536, 0, ''), day: 2, time: '14:00' },
        { ...pick('n13', 'Dumbo', 'Brooklyn Bridge', 'see', 40.70565, -73.99642, 0, 'Walk it towards Brooklyn'), day: 3, time: '10:00', mode: 'transit' },
        { ...pick('n14', 'Dumbo', "Juliana's Pizza", 'eat', 40.70274, -73.99343, 18, 'Lunch'), day: 3, time: '12:30', cost: 36 }
      ],
      spend: [], bookings: [],
      todo: [{ id: 't1', text: 'Passports', done: true }, { id: 't2', text: 'ESTA travel permit', done: false }, { id: 't3', text: 'Travel insurance', done: false }]
    },
    {
      id: 'bath', name: 'Day out in Bath', kind: 'small', place: 'Bath, England',
      lat: 51.3813, lng: -2.3590, start: addDays(today, 20), days: 1, people: 2, cur: 'GBP', rate: 1, cheap: 15,
      fares: { transit: 3, taxiBase: 3.5, taxiKm: 1.8 },
      budget: { flights: 0, stay: 0, food: 50, sights: 60, around: 45, other: 15 },
      places: [
        p('b1', 'Bath Spa station', 'transport', 51.3777, -2.3570, 1, '10:00', 0, 'walk', ''),
        p('b2', 'Roman Baths', 'see', 51.3811, -2.3596, 1, '10:30', 50, 'walk', 'Cheaper booked online'),
        p('b3', 'Pulteney Bridge', 'see', 51.3831, -2.3578, 1, '13:00', 0, 'walk', ''),
        p('b4', 'Royal Crescent', 'see', 51.3873, -2.3684, 1, '14:30', 0, 'walk', '')
      ],
      spend: [], bookings: [],
      todo: [{ id: 't1', text: 'Book train seats', done: false }, { id: 't2', text: 'Book Roman Baths slot', done: false }]
    }
  ];
}
