// Adds demo response teams, one demo tourist and a few sample incidents.
// Safe to run more than once. Usage: npm run seed
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const ResponseTeam = require('../models/ResponseTeam');
const Incident = require('../models/Incident');

const TEAMS = [
  { name: 'City Police Patrol', type: 'police', phone: '100', area: 'City centre', contactPerson: 'Inspector Sharma' },
  { name: 'Ambulance Unit 1', type: 'medical', phone: '108', area: 'Old city and highway', contactPerson: 'Dr. Mehta' },
  { name: 'Tourist Help Desk', type: 'general', phone: '1363', area: 'All tourist sites', contactPerson: 'Front desk' },
  { name: 'Fire and Rescue', type: 'fire', phone: '101', area: 'District wide' },
];

const SAMPLES = [
  { category: 'theft', description: 'Phone snatched near the market entrance by someone on a scooter.', lat: 26.9239, lng: 75.8267, address: 'Hawa Mahal Road, Jaipur', hoursAgo: 52, status: 'Resolved' },
  { category: 'medical', description: 'My father feels dizzy and short of breath after the fort climb. We need a doctor.', lat: 26.9855, lng: 75.8513, address: 'Amer Fort parking', hoursAgo: 30, status: 'Assigned' },
  { category: 'unsafe_location', description: 'Street lights are off on this lane and a few people are loitering after 9 pm.', lat: 26.9124, lng: 75.7873, address: 'Near Jaipur railway station', hoursAgo: 20, status: 'Under Review' },
  { category: 'accident', description: 'Auto-rickshaw and a bike collided at the crossing. One person has a leg injury.', lat: 26.9157, lng: 75.8189, address: 'MI Road crossing', hoursAgo: 8, status: 'Pending' },
  { category: 'lost_person', description: 'My 7 year old son wearing a red T-shirt got separated from us near the gate.', lat: 26.9258, lng: 75.8237, address: 'City Palace gate 2', hoursAgo: 3, status: 'Pending' },
  { category: 'other', description: 'The taxi driver is asking for double the fare and refuses to use the meter.', lat: 26.8242, lng: 75.8122, address: 'Jaipur airport pickup', hoursAgo: 80, status: 'Resolved' },
];

async function main() {
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });

  for (const team of TEAMS) await ResponseTeam.updateOne({ name: team.name }, { $setOnInsert: team }, { upsert: true });

  let tourist = await User.findOne({ email: 'demo.tourist@safeyatra.test' });
  if (!tourist) {
    tourist = await User.create({
      name: 'Demo Tourist',
      email: 'demo.tourist@safeyatra.test',
      phone: '+91 90000 00000',
      password: 'Tourist123',
      emergencyContact: { name: 'Family contact', phone: '+91 91111 11111' },
    });
  }

  if ((await Incident.countDocuments({ tourist: tourist._id })) === 0) {
    const team = await ResponseTeam.findOne({ name: 'Ambulance Unit 1' });
    for (const s of SAMPLES) {
      const created = new Date(Date.now() - s.hoursAgo * 36e5);
      const history = [{ status: 'Pending', at: created, by: tourist._id }];
      const order = ['Pending', 'Under Review', 'Assigned', 'Resolved'];
      order.slice(1, order.indexOf(s.status) + 1).forEach((status, i) => history.push({ status, at: new Date(created.getTime() + (i + 1) * 36e5), by: tourist._id }));
      await Incident.create({
        tourist: tourist._id,
        category: s.category,
        description: s.description,
        location: { lat: s.lat, lng: s.lng, address: s.address },
        incidentTime: created,
        status: s.status,
        statusHistory: history,
        assignedTeam: ['Assigned', 'Resolved'].includes(s.status) ? team._id : undefined,
        resolvedAt: s.status === 'Resolved' ? history[history.length - 1].at : undefined,
        createdAt: created,
      });
    }
  }
  console.log('Demo data ready.');
  console.log('Demo tourist login: demo.tourist@safeyatra.test / Tourist123');
}

main()
  .catch((err) => console.error('Seeding failed:', err.message))
  .finally(() => mongoose.disconnect());
