import { getDb } from '../lib/db.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const db = await getDb()
    const reviews = await db
      .collection('review')
      .find({ approved: true }, { projection: { reviewer: 1, review: 1 } })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray()

    return res.status(200).json(reviews)
  } catch (error) {
    console.error('Database error:', error)
    return res.status(500).json({ error: 'Could not load reviews' })
  }
}
