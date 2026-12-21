// Vercel invokes this single Node function for /api/*, with the original
// request URL (including search parameters) available to the Express router.
import { createVercelApp } from '../backend/src/vercel.js'

export default createVercelApp()
