// Lists every spoken text so tools/gen_voices.py can pre-record it.
import { writeFileSync } from 'node:fs'
import { allLines } from '../src/content'

writeFileSync('tools/voice-lines.json', JSON.stringify(allLines(), null, 1))
console.log(allLines().length, 'lines')
