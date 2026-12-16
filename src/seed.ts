// One-time setup: creates the two companies and the first manager account.
// Run: npm run seed   (reads SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_COMPANIES from .env)
import { getPayload } from 'payload'
import config from './payload.config'

const p = await getPayload({ config })
const companies = (process.env.SEED_COMPANIES || '').split(',').map((s) => s.trim()).filter(Boolean)
for (const name of companies) {
  const { totalDocs } = await p.count({ collection: 'companies', where: { name: { equals: name } } })
  if (!totalDocs) await p.create({ collection: 'companies', data: { name } })
}
const email = process.env.SEED_ADMIN_EMAIL
const password = process.env.SEED_ADMIN_PASSWORD
if (email && password) {
  const { totalDocs } = await p.count({ collection: 'users', where: { email: { equals: email } } })
  const company = (await p.find({ collection: 'companies', limit: 1 })).docs[0]
  if (!totalDocs && company)
    await p.create({ collection: 'users', data: { email, password, name: 'Manager', phone: '00000000', company: company.id, role: 'admin', active: true } })
}
console.log('seed done')
process.exit(0)
