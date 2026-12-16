import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import sharp from 'sharp'
import { Users } from './collections/Users'
import { Companies } from './collections/Companies'
import { Media } from './collections/Media'
import { Products } from './collections/Products'
import { Orders } from './collections/Orders'
import { PushSubscriptions } from './collections/PushSubscriptions'
import { migrations } from './migrations'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const smtp = process.env.SMTP_HOST && process.env.SMTP_USER

export default buildConfig({
  admin: { user: Users.slug, importMap: { baseDir: path.resolve(dirname) } },
  collections: [Users, Companies, Products, Orders, Media, PushSubscriptions],
  i18n: { supportedLanguages: { ar, en }, fallbackLanguage: 'ar' },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URI || '' }, push: process.env.NODE_ENV !== 'production', prodMigrations: migrations }),
  upload: { limits: { fileSize: 3 * 1024 * 1024 } },
  sharp,
  ...(smtp
    ? {
        email: nodemailerAdapter({
          defaultFromAddress: process.env.SMTP_FROM || process.env.SMTP_USER!,
          defaultFromName: 'Lista',
          transportOptions: {
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 465),
            secure: Number(process.env.SMTP_PORT || 465) === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          },
        }),
      }
    : {}),
})
