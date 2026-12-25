const { defineConfig } = require("vite");
require("dotenv").config();
const react = require("@vitejs/plugin-react");
module.exports = defineConfig({ root: "frontend", plugins: [react()], server: { port: 5173, proxy: { "/api": `http://localhost:${process.env.PORT || 3003}` } }, build: { outDir: "dist", emptyOutDir: true } });
