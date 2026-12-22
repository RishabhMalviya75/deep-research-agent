// Vercel serverless function: GET /api/health
export default function handler(req, res) {
  return res.status(200).json({ message: "Healthy" });
}
