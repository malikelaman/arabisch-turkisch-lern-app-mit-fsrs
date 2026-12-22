import { checkContent } from '../src/content/check'
const errors = checkContent()
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log('Inhalte sind gültig.')
