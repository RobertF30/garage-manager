module.exports = {
    testEnvironment: "node",
    transform: {
        "^.+\\.js$": "babel-jest"
    },
    collectCoverage: true,
    collectCoverageFrom: [
        "server/**/*.js",
        "!server/app.js",
        "!server/utils/generator.js",
        "!server/graphql/schema.js"
    ]
};