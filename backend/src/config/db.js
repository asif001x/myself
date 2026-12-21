import mongoose from 'mongoose'

mongoose.set('bufferCommands', false)

let connecting

export function connect(uri) {
  if (ready()) return Promise.resolve()
  if (!connecting) {
    connecting = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      minPoolSize: 0,
      maxPoolSize: 5,
      maxIdleTimeMS: 60000,
    }).finally(() => { connecting = undefined })
  }
  return connecting
}

export const disconnect = () => mongoose.disconnect()
export const ready = () => mongoose.connection.readyState === 1
