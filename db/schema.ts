import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const records=sqliteTable('records',{id:text('id').primaryKey(),owner:text('owner').notNull(),data:text('data').notNull(),ts:integer('ts').notNull()})
