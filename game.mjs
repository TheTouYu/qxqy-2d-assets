// Shared tools resolve from this project's recorded host.
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
const lock=JSON.parse(readFileSync(new URL('./.agents/skills.lock.json',import.meta.url)))
await import(pathToFileURL(join(lock.mainRepo,'frameworks/game-studio/studio.mjs')))
