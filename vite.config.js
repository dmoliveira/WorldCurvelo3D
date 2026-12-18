import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'

const {version} = JSON.parse(readFileSync('./package.json','utf8'))
export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  build: {
    rolldownOptions: { output: { codeSplitting: { groups: [{name:'three',test:/node_modules\/three/}] } } },
    chunkSizeWarningLimit: 750,
  },
})
