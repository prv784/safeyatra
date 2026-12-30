const mongoose = require('mongoose');
const { TEAM_TYPES } = require('../constants');

const responseTeamSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80, unique: true },
    type: { type: String, enum: TEAM_TYPES, default: 'general' },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    contactPerson: { type: String, trim: true, maxlength: 80 },
    area: { type: String, trim: true, maxlength: 120 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ResponseTeam', responseTeamSchema);
