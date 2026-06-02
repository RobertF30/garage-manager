const mongoose = require("mongoose");

mongoose.connect(
    "mongodb://admin:1234@ac-duxyrgk-shard-00-00.okm0xiv.mongodb.net:27017,ac-duxyrgk-shard-00-01.okm0xiv.mongodb.net:27017,ac-duxyrgk-shard-00-02.okm0xiv.mongodb.net:27017/?ssl=true&replicaSet=atlas-t00g95-shard-0&authSource=admin&appName=Cluster0"
);

module.exports = mongoose;