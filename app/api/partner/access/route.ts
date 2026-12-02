import { access, failure, partner, response } from "@/lib/partner/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const user=await partner();return response({email:user.email}); }
  catch(error){ return failure(error); }
}
export async function POST(request: Request) {
  try {
    return await access(request);
  } catch (error) {
    return failure(error);
  }
}
