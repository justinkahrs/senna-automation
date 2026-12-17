import type { APIRoute } from "astro";
import { subscribe } from "@/server/routes/newsletter";

export const prerender = false;
export const POST: APIRoute = ({ request, clientAddress }) => subscribe(request, clientAddress);
