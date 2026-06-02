const mongoose = require("../mongo");

const MessageSchema = new mongoose.Schema({
    sender: String,
    text: String,
    time: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Message", MessageSchema);