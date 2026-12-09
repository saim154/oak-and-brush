import { MongoClient } from 'mongodb'

let clientPromise

// Reuse one connection between requests
export async function getDb() {
  if (!clientPromise) {
    clientPromise = new MongoClient(process.env.MONGODB_URI)
      .connect()
      .catch((error) => {
        clientPromise = undefined
        throw error
      })
  }
  const client = await clientPromise
  return client.db('oakandbrush')
}
