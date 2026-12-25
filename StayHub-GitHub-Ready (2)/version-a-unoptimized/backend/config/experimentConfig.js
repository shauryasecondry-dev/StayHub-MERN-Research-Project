// usage: npm start -- B4   (an env var such as COMPRESSION=true overrides the preset)
const names = ["PAGINATION", "SERVER_SEARCH", "DEBOUNCE", "COMPRESSION", "CACHE", "LAZY_LOADING"];
const keys = ["paginate", "serverSearch", "debounce", "compress", "cache", "lazy"];
const presets = { A: [], B1: [0], B2: [1], B3: [2], B4: [3], B5: [4], B6: [5], B7: [0, 1, 2, 3, 4, 5],
  C2: [0, 1], C3: [0, 1, 2], C4: [0, 1, 2, 3], C5: [0, 1, 2, 3, 4] }; // C = cumulative
const config = process.argv[2] || process.env.CONFIG || process.env.DEFAULT_CONFIG || "A";
if (!presets[config]) throw new Error("Unknown configuration " + config);
const flags = { config };
keys.forEach((k, i) => {
  const v = process.env[names[i]];
  if (v && v !== "true" && v !== "false") throw new Error(names[i] + " must be true or false");
  if (v && (v === "true") !== presets[config].includes(i)) flags.config = "custom";
  flags[k] = v ? v === "true" : presets[config].includes(i);
});
module.exports = flags;
