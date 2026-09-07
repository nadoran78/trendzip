import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import aitDevtools from "@apps-in-toss/devtools/unplugin";

const isDebugBuild = process.env.RELEASE_CHANNEL === 'dogfood'

// https://vite.dev/config/
export default defineConfig({
  define: {
    __DEBUG_BUILD__: JSON.stringify(isDebugBuild),
  },
  plugins: [aitDevtools.vite(), react()],
})
