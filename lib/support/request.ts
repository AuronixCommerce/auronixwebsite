import { z } from "zod";
import { TICKET_CATEGORIES } from "@/lib/constants";
export const supportRequestSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 characters).").max(120),
  email: z.string().trim().email("Enter a valid reply email.").max(320),
  category: z.string().trim().refine(value => TICKET_CATEGORIES.some(category => category.toLowerCase() === value.toLowerCase()), "Choose a support category."),
  subject: z.string().trim().min(3, "Add a subject of at least 3 characters.").max(150),
  message: z.string().trim().min(10, "Describe your request in at least 10 characters.").max(5000),
  confirmed: z.literal(true),
});
